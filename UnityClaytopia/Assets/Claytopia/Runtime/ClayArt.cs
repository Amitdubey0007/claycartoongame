using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Claytopia
{
    public static class ClayArt
    {
        static readonly Dictionary<Color32, Material> materials = new();
        static Texture2D pigment, normal;
        static Material template;
        static void Init()
        {
            if (pigment != null) return;
            template = Resources.Load<Material>("ClayMaterial");
            const int size = 128;
            pigment = new Texture2D(size,size,TextureFormat.RGBA32,true) { name="Hand pressed pigment", wrapMode=TextureWrapMode.Repeat };
            normal = new Texture2D(size,size,TextureFormat.RGBA32,true,true) { name="Fingerprint normal", wrapMode=TextureWrapMode.Repeat };
            var h = new float[size,size];
            for(int y=0;y<size;y++) for(int x=0;x<size;x++)
            {
                float u=x/(float)size,v=y/(float)size;
                float r=Vector2.Distance(new Vector2(u,v),new Vector2(.48f,.53f));
                float ridges=Mathf.Sin(r*142f + 3f*Mathf.Sin(u*7f))*Mathf.Exp(-r*r*8f);
                float m=Mathf.PerlinNoise(u*9f,v*9f);
                h[x,y]=.5f+.025f*ridges+.07f*m+.012f*Mathf.PerlinNoise(u*70,v*70);
                pigment.SetPixel(x,y,Color.Lerp(new Color(.83f,.80f,.78f),Color.white,m*.65f+.35f));
            }
            for(int y=0;y<size;y++) for(int x=0;x<size;x++)
            {
                float dx=(h[(x+1)%size,y]-h[(x+size-1)%size,y])*3f;
                float dy=(h[x,(y+1)%size]-h[x,(y+size-1)%size])*3f;
                Vector3 n=new Vector3(-dx,-dy,1).normalized;
                normal.SetPixel(x,y,new Color(n.x*.5f+.5f,n.y*.5f+.5f,n.z*.5f+.5f,1));
            }
            pigment.Apply(); normal.Apply();
        }
        public static Material Mat(Color color)
        {
            Init(); Color32 key=color;
            if(materials.TryGetValue(key,out var m)) return m;
            var shader=Shader.Find(GraphicsSettings.currentRenderPipeline != null ? "Universal Render Pipeline/Lit" : "Standard");
            if(shader==null)shader=Shader.Find("Standard");
            m=template!=null ? new Material(template) : new Material(shader);
            m.name="Clay / "+ColorUtility.ToHtmlStringRGB(color);
            if(m.HasProperty("_BaseColor"))m.SetColor("_BaseColor",color);
            if(m.HasProperty("_Color"))m.SetColor("_Color",color);
            if(m.HasProperty("_BaseMap"))m.SetTexture("_BaseMap",pigment);
            if(m.HasProperty("_MainTex"))m.SetTexture("_MainTex",pigment);
            if(m.HasProperty("_BumpMap")){m.SetTexture("_BumpMap",normal);m.SetFloat("_BumpScale",.5f);m.EnableKeyword("_NORMALMAP");}
            if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",.27f);
            if(m.HasProperty("_Glossiness"))m.SetFloat("_Glossiness",.27f);
            if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",0f);
            materials[key]=m; return m;
        }
        public static GameObject Part(Transform parent, string name, PrimitiveType type, Vector3 pos, Vector3 size, Color color, bool solid=false)
        {
            var go=GameObject.CreatePrimitive(type);go.name=name;go.transform.SetParent(parent,false);
            go.transform.localPosition=pos;go.transform.localScale=size;
            go.GetComponent<Renderer>().sharedMaterial=Mat(color);
            if(!solid){var c=go.GetComponent<Collider>(); c.enabled=false; Object.Destroy(c);}
            else go.layer=8;
            return go;
        }
        public static Transform Group(Transform parent,string name,Vector3 pos)
        {
            var go=new GameObject(name);go.transform.SetParent(parent,false);go.transform.localPosition=pos;return go.transform;
        }
        public static Transform Character(Transform parent, Color coat, int hero, bool enemy=false, bool boss=false)
        {
            var root=Group(parent,"Handmade sculpt",Vector3.zero);
            Color skin=enemy?Color.Lerp(coat,new Color(.92f,.73f,.51f),.35f):new Color(1,.74f,.48f);
            if(hero==3&&!enemy)skin=new Color(.68f,.76f,.82f);
            if(hero==4&&!enemy)skin=new Color(.36f,.77f,.51f);
            Part(root,"Body",PrimitiveType.Sphere,new Vector3(0,.92f,0),new Vector3(.86f,.95f,.63f),coat);
            Part(root,"Head",PrimitiveType.Sphere,new Vector3(0,1.64f,.02f),new Vector3(1.02f,.96f,.87f),skin);
            for(int s=-1;s<=1;s+=2)
            {
                Part(root,"Eye",PrimitiveType.Sphere,new Vector3(.20f*s,1.74f,.38f),new Vector3(.21f,.24f,.13f),Color.white);
                Part(root,"Pupil",PrimitiveType.Sphere,new Vector3(.20f*s,1.73f,.44f),new Vector3(.10f,.14f,.075f),new Color(.09f,.07f,.1f));
                Part(root,"Cheek",PrimitiveType.Sphere,new Vector3(.34f*s,1.51f,.32f),new Vector3(.18f,.10f,.09f),new Color(.91f,.37f,.35f));
                var arm=Group(root,s<0?"Left arm":"Right arm",new Vector3(s*.49f,1.15f,0));
                Part(arm,"Sleeve",PrimitiveType.Capsule,new Vector3(0,-.22f,0),new Vector3(.24f,.29f,.24f),coat);
                Part(arm,"Hand",PrimitiveType.Sphere,new Vector3(0,-.47f,0),new Vector3(.25f,.24f,.26f),skin);
                var leg=Group(root,s<0?"Left leg":"Right leg",new Vector3(s*.23f,.53f,0));
                Part(leg,"Leg",PrimitiveType.Capsule,new Vector3(0,-.17f,0),new Vector3(.28f,.23f,.28f),Color.Lerp(coat,Color.black,.35f));
                Part(leg,"Boot",PrimitiveType.Sphere,new Vector3(0,-.37f,.14f),new Vector3(.36f,.28f,.52f),new Color(.27f,.18f,.15f));
            }
            Part(root,"Nose",PrimitiveType.Sphere,new Vector3(0,1.56f,.45f),new Vector3(.22f,.18f,.21f),skin);
            Part(root,"Smile",PrimitiveType.Sphere,new Vector3(0,1.40f,.38f),new Vector3(.28f,.075f,.10f),new Color(.29f,.12f,.13f));
            Color trim=enemy?new Color(.42f,.12f,.16f):Color.Lerp(coat,Color.white,.35f);
            Part(root,"Hat band",PrimitiveType.Sphere,new Vector3(0,2.02f,0),new Vector3(1.12f,.21f,.95f),trim);
            if(hero==1 || boss)
            {
                Part(root,"Hat crown",PrimitiveType.Capsule,new Vector3(0,2.22f,0),new Vector3(.65f,.31f,.65f),trim);
                Part(root,"Crown jewel",PrimitiveType.Sphere,new Vector3(0,2.24f,.33f),new Vector3(.22f,.24f,.1f),new Color(1,.78f,.1f));
            }
            else if(hero==4||enemy)for(int s=-1;s<=1;s+=2)
                Part(root,"Horn",PrimitiveType.Capsule,new Vector3(s*.35f,2.12f,0),new Vector3(.18f,.24f,.18f),trim).transform.localRotation=Quaternion.Euler(0,0,s*-25);
            else Part(root,"Cap",PrimitiveType.Sphere,new Vector3(0,2.07f,0),new Vector3(.9f,.43f,.78f),trim);
            Part(root,"Belt",PrimitiveType.Sphere,new Vector3(0,.73f,0),new Vector3(.85f,.19f,.65f),new Color(.30f,.20f,.16f));
            Part(root,"Buckle",PrimitiveType.Cube,new Vector3(0,.73f,.34f),new Vector3(.22f,.17f,.07f),new Color(1,.72f,.20f));
            return root;
        }
        public static void Weapon(Transform model,int id)
        {
            var arm=model.Find("Right arm"); var w=Group(arm,"Weapon",new Vector3(0,-.45f,.12f));
            Part(w,"Grip",PrimitiveType.Capsule,new Vector3(0,0,.16f),new Vector3(.12f,.12f,.12f),new Color(.36f,.23f,.12f));
            var color=new[]{new Color(.69f,.79f,.81f),new Color(.43f,.88f,.99f),new Color(1,.75f,.21f),new Color(.62f,.89f,1),new Color(.75f,.49f,1)}[id];
            if(id==2||id==3)Part(w,"Weapon head",PrimitiveType.Sphere,new Vector3(0,.12f,.55f),new Vector3(.35f,.35f,.35f),color);
            else Part(w,"Blade",PrimitiveType.Capsule,new Vector3(0,.12f,.48f),new Vector3(.20f,.44f,.11f),color).transform.localRotation=Quaternion.Euler(65,0,0);
        }
        public static void Pose(Transform model,float speed,float attack,float time,bool airborne)
        {
            float swing=Mathf.Sin(time*12)*Mathf.Clamp01(speed/5)*32;
            model.Find("Left leg").localRotation=Quaternion.Euler(airborne?-22:swing,0,0);
            model.Find("Right leg").localRotation=Quaternion.Euler(airborne?22:-swing,0,0);
            model.Find("Left arm").localRotation=Quaternion.Euler(-swing*.6f,0,0);
            model.Find("Right arm").localRotation=Quaternion.Euler(attack>0?-100*Mathf.Sin(attack*Mathf.PI):swing*.6f,0,0);
            model.localPosition=new Vector3(0,airborne?0:Mathf.Abs(Mathf.Sin(time*12))*.055f*Mathf.Clamp01(speed/5),0);
        }
    }
}
