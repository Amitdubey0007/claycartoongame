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
            const int size = 256;
            pigment = new Texture2D(size,size,TextureFormat.RGBA32,true) { name="Hand pressed pigment", wrapMode=TextureWrapMode.Repeat };
            normal = new Texture2D(size,size,TextureFormat.RGBA32,true,true) { name="Fingerprint normal", wrapMode=TextureWrapMode.Repeat };
            var h = new float[size,size];
            for(int y=0;y<size;y++) for(int x=0;x<size;x++)
            {
                float u=x/(float)size,v=y/(float)size;
                float r=Vector2.Distance(new Vector2(u,v),new Vector2(.48f,.53f));
                float ridges=Mathf.Sin(r*142f + 3f*Mathf.Sin(u*7f))*Mathf.Exp(-r*r*8f);
                float m=Mathf.PerlinNoise(u*9f,v*9f);
                float grain=Mathf.PerlinNoise(u*53,v*53);
                float pinches=Mathf.PerlinNoise(u*4.2f+8,v*4.2f+3);
                h[x,y]=.5f+.047f*ridges+.065f*m+.025f*pinches+.014f*grain;
                float tonal=Mathf.Clamp01(.32f+m*.43f+pinches*.16f+grain*.09f);
                pigment.SetPixel(x,y,Color.Lerp(new Color(.69f,.65f,.59f),new Color(.99f,.98f,.95f),tonal));
            }
            for(int y=0;y<size;y++) for(int x=0;x<size;x++)
            {
                float dx=(h[(x+1)%size,y]-h[(x+size-1)%size,y])*5f;
                float dy=(h[x,(y+1)%size]-h[x,(y+size-1)%size])*5f;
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
            if(m.HasProperty("_BumpMap")){m.SetTexture("_BumpMap",normal);m.SetFloat("_BumpScale",.85f);m.EnableKeyword("_NORMALMAP");}
            if(m.HasProperty("_Smoothness"))m.SetFloat("_Smoothness",.19f);
            if(m.HasProperty("_Glossiness"))m.SetFloat("_Glossiness",.19f);
            if(m.HasProperty("_Metallic"))m.SetFloat("_Metallic",0f);
            materials[key]=m; return m;
        }
        public static GameObject Part(Transform parent, string name, PrimitiveType type, Vector3 pos, Vector3 size, Color color, bool solid=false)
        {
            var go=GameObject.CreatePrimitive(type);go.name=name;go.transform.SetParent(parent,false);
            go.transform.localPosition=pos;go.transform.localScale=size;
            var filter=go.GetComponent<MeshFilter>();
            if(type==PrimitiveType.Sphere && name!="Eye" && name!="Pupil")
                filter.sharedMesh=SculptMesh.Lump((int)((Mathf.Abs(pos.x*127+pos.y*83+pos.z*41)+size.x*32)%4));
            if(type==PrimitiveType.Cube && name!="Distant clay sea" && (size.y>.045f))filter.sharedMesh=SculptMesh.RoundedBox();
            var renderer=go.GetComponent<Renderer>();renderer.sharedMaterial=Mat(color);
            if(size.magnitude<.30f)renderer.shadowCastingMode=ShadowCastingMode.Off;
            if(!solid){var c=go.GetComponent<Collider>(); c.enabled=false; Object.Destroy(c);}
            else go.layer=8;
            return go;
        }
        public static Transform Group(Transform parent,string name,Vector3 pos)
        {
            var go=new GameObject(name);go.transform.SetParent(parent,false);go.transform.localPosition=pos;return go.transform;
        }
        public static Transform Character(Transform parent, Color coat, int hero, bool enemy=false, bool boss=false, int world=0)
        {
            if(boss)return Guardian(parent,world);
            var root=Group(parent,"Handmade sculpt",Vector3.zero);
            Color skin=enemy?Color.Lerp(coat,new Color(.92f,.73f,.51f),.35f):new Color(.88f,.63f,.39f);
            if(hero==3&&!enemy)skin=new Color(.68f,.76f,.82f);
            if(hero==4&&!enemy)skin=new Color(.36f,.77f,.51f);
            Part(root,"Body",PrimitiveType.Sphere,new Vector3(0,.92f,0),new Vector3(.89f,.98f,.69f),coat);
            Part(root,"Head",PrimitiveType.Sphere,new Vector3(0,1.64f,.02f),new Vector3(1.05f,.91f,.91f),skin);
            for(int s=-1;s<=1;s+=2)
            {
                Part(root,"Eye",PrimitiveType.Sphere,new Vector3(.20f*s,1.74f,.38f),new Vector3(.21f,.24f,.13f),new Color(.97f,.93f,.82f));
                Part(root,"Pupil",PrimitiveType.Sphere,new Vector3(.20f*s,1.73f,.44f),new Vector3(.10f,.14f,.075f),new Color(.09f,.07f,.1f));
                Part(root,"Iris",PrimitiveType.Sphere,new Vector3(.20f*s,1.73f,.473f),new Vector3(.057f,.080f,.035f),new Color(.26f,.42f,.28f));
                Part(root,"Eye glint",PrimitiveType.Sphere,new Vector3(.20f*s-.02f,1.77f,.493f),new Vector3(.028f,.033f,.018f),Color.white);
                Part(root,"Eyebrow",PrimitiveType.Sphere,new Vector3(.20f*s,1.89f,.39f),new Vector3(.22f,.065f,.075f),new Color(.33f,.20f,.14f)).transform.localRotation=Quaternion.Euler(0,0,s*8);
                Part(root,"Ear",PrimitiveType.Sphere,new Vector3(.52f*s,1.61f,.015f),new Vector3(.20f,.32f,.22f),skin);
                Part(root,"Cheek",PrimitiveType.Sphere,new Vector3(.34f*s,1.51f,.32f),new Vector3(.18f,.10f,.09f),new Color(.91f,.37f,.35f));
                var arm=Group(root,s<0?"Left arm":"Right arm",new Vector3(s*.49f,1.15f,0));
                Part(arm,"Sleeve",PrimitiveType.Capsule,new Vector3(0,-.22f,0),new Vector3(.24f,.29f,.24f),coat);
                Part(arm,"Hand",PrimitiveType.Sphere,new Vector3(0,-.47f,0),new Vector3(.27f,.25f,.27f),skin);
                Part(arm,"Cuff",PrimitiveType.Sphere,new Vector3(0,-.35f,0),new Vector3(.29f,.11f,.29f),Color.Lerp(coat,Color.black,.27f));
                Part(arm,"Thumb",PrimitiveType.Sphere,new Vector3(-s*.104f,-.43f,.08f),new Vector3(.13f,.17f,.13f),skin);
                var leg=Group(root,s<0?"Left leg":"Right leg",new Vector3(s*.23f,.53f,0));
                Part(leg,"Leg",PrimitiveType.Capsule,new Vector3(0,-.17f,0),new Vector3(.28f,.23f,.28f),Color.Lerp(coat,Color.black,.35f));
                Part(leg,"Boot",PrimitiveType.Sphere,new Vector3(0,-.37f,.14f),new Vector3(.36f,.28f,.52f),new Color(.31f,.22f,.17f));
                Part(leg,"Boot sole",PrimitiveType.Sphere,new Vector3(0,-.46f,.14f),new Vector3(.39f,.10f,.54f),new Color(.18f,.14f,.11f));
                Part(leg,"Boot strap",PrimitiveType.Sphere,new Vector3(0,-.27f,.11f),new Vector3(.35f,.10f,.35f),new Color(.55f,.36f,.20f));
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
            else
            {
                Part(root,"Cap",PrimitiveType.Sphere,new Vector3(0,2.07f,0),new Vector3(.99f,.39f,.86f),Color.Lerp(coat,new Color(.68f,.50f,.25f),.35f));
                Part(root,"Cap brim",PrimitiveType.Sphere,new Vector3(0,2.005f,.46f),new Vector3(.83f,.11f,.44f),Color.Lerp(coat,Color.black,.18f));
                Part(root,"Cap button",PrimitiveType.Sphere,new Vector3(0,2.26f,0),new Vector3(.14f,.10f,.14f),trim);
            }
            if(!enemy)
            {
                Color leather=new Color(.46f,.26f,.14f), scarf=new Color(.75f,.25f,.17f);
                Part(root,"Backpack",PrimitiveType.Sphere,new Vector3(0,1.00f,-.37f),new Vector3(.69f,.75f,.42f),leather);
                Part(root,"Pack flap",PrimitiveType.Sphere,new Vector3(0,1.25f,-.54f),new Vector3(.70f,.27f,.18f),new Color(.72f,.48f,.26f));
                Part(root,"Pack pocket",PrimitiveType.Sphere,new Vector3(0,.89f,-.60f),new Vector3(.42f,.31f,.13f),new Color(.62f,.39f,.21f));
                Part(root,"Pack buckle",PrimitiveType.Cube,new Vector3(0,1.13f,-.66f),new Vector3(.17f,.14f,.06f),new Color(.87f,.68f,.33f));
                for(int i=-1;i<=1;i+=2)Part(root,"Shoulder strap",PrimitiveType.Capsule,new Vector3(i*.27f,1.03f,.31f),new Vector3(.10f,.35f,.08f),leather);
                Part(root,"Scarf collar",PrimitiveType.Sphere,new Vector3(0,1.32f,0),new Vector3(.80f,.20f,.67f),scarf);
                Part(root,"Scarf knot",PrimitiveType.Sphere,new Vector3(.24f,1.29f,.27f),new Vector3(.22f,.20f,.19f),scarf);
                Part(root,"Scarf tail",PrimitiveType.Sphere,new Vector3(.34f,1.13f,-.21f),new Vector3(.20f,.40f,.1f),scarf).transform.localRotation=Quaternion.Euler(24,0,24);
            }
            Part(root,"Belt",PrimitiveType.Sphere,new Vector3(0,.73f,0),new Vector3(.85f,.19f,.65f),new Color(.30f,.20f,.16f));
            Part(root,"Buckle",PrimitiveType.Cube,new Vector3(0,.73f,.34f),new Vector3(.22f,.17f,.07f),new Color(1,.72f,.20f));
            return root;
        }
        static Transform Guardian(Transform parent,int world)
        {
            var r=Group(parent,"Guardian sculpt",Vector3.zero);
            Color clay=Color.Lerp(Progress.Ground[world],new Color(.28f,.22f,.18f),.50f);
            Color plate=Color.Lerp(clay,new Color(.73f,.66f,.52f),.32f);
            Color accent=world==0||world==7?new Color(.39f,.49f,.20f):Color.Lerp(Progress.Ground[world],Color.white,.28f);
            Color ember=world==2||world==8?new Color(.44f,.88f,.96f):new Color(.98f,.63f,.16f);
            Part(r,"Guardian core",PrimitiveType.Sphere,new Vector3(0,1.0f,0),new Vector3(1.33f,1.41f,1.02f),clay);
            Part(r,"Carved chest plate",PrimitiveType.Cube,new Vector3(0,1.05f,.40f),new Vector3(.78f,.75f,.20f),plate).transform.localRotation=Quaternion.Euler(-10,0,0);
            Part(r,"Heart crystal rim",PrimitiveType.Sphere,new Vector3(0,1.13f,.57f),new Vector3(.53f,.56f,.21f),new Color(.32f,.25f,.18f));
            Part(r,"Heart crystal",PrimitiveType.Sphere,new Vector3(0,1.13f,.69f),new Vector3(.32f,.39f,.18f),ember);
            Part(r,"Guardian head",PrimitiveType.Sphere,new Vector3(0,1.98f,0),new Vector3(1.16f,1.0f,.97f),plate);
            Part(r,"Lower carved jaw",PrimitiveType.Sphere,new Vector3(0,1.66f,.23f),new Vector3(.86f,.39f,.62f),clay);
            Part(r,"Carved mouth",PrimitiveType.Sphere,new Vector3(0,1.75f,.51f),new Vector3(.57f,.12f,.14f),new Color(.20f,.14f,.11f));
            for(int side=-1;side<=1;side+=2)
            {
                Part(r,"Eye socket",PrimitiveType.Sphere,new Vector3(side*.27f,2.02f,.43f),new Vector3(.31f,.26f,.18f),new Color(.22f,.17f,.12f));
                Part(r,"Amber eye",PrimitiveType.Sphere,new Vector3(side*.27f,2.02f,.54f),new Vector3(.19f,.14f,.08f),ember);
                Part(r,"Stone brow",PrimitiveType.Cube,new Vector3(side*.27f,2.17f,.45f),new Vector3(.43f,.19f,.23f),clay).transform.localRotation=Quaternion.Euler(0,0,side*20);
                Part(r,"Crown branch",PrimitiveType.Capsule,new Vector3(side*.42f,2.45f,0),new Vector3(.24f,.43f,.24f),clay).transform.localRotation=Quaternion.Euler(0,0,-side*33);
                Part(r,"Crown growth",PrimitiveType.Sphere,new Vector3(side*.43f,2.65f,.06f),new Vector3(.48f,.43f,.47f),accent);
                var arm=Group(r,side<0?"Left arm":"Right arm",new Vector3(side*.66f,1.51f,0));
                Part(arm,"Rounded boulder shoulder",PrimitiveType.Sphere,new Vector3(side*.13f,0,0),new Vector3(.56f,.56f,.62f),plate);
                Part(arm,"Upper arm",PrimitiveType.Capsule,new Vector3(side*.13f,-.32f,0),new Vector3(.42f,.38f,.41f),clay);
                Part(arm,"Massive gauntlet",PrimitiveType.Cube,new Vector3(side*.18f,-.75f,.06f),new Vector3(.64f,.65f,.61f),plate).transform.localRotation=Quaternion.Euler(0,0,side*8);
                Part(arm,"Gauntlet knuckles",PrimitiveType.Sphere,new Vector3(side*.18f,-.85f,.40f),new Vector3(.51f,.32f,.21f),clay);
                for(int i=0;i<3;i++)
                    Part(arm,"Moss/ore patch",PrimitiveType.Sphere,new Vector3(side*.13f+(i-1)*.14f,.18f+(i%2)*.06f,.14f),new Vector3(.29f,.19f,.35f),accent);
                var leg=Group(r,side<0?"Left leg":"Right leg",new Vector3(side*.33f,.55f,0));
                Part(leg,"Stone leg",PrimitiveType.Capsule,new Vector3(0,-.12f,0),new Vector3(.47f,.30f,.48f),clay);
                Part(leg,"Stone boot",PrimitiveType.Cube,new Vector3(0,-.39f,.18f),new Vector3(.62f,.30f,.76f),plate);
            }
            // World-specific silhouettes: forest bark, rock/crystal, coral, candy & alien spines.
            for(int i=0;i<5;i++)
            {
                float x=(i-2)*.18f;
                var spike=Part(r,world==0||world==7?"Crown leaf":"Crystal ridge",PrimitiveType.Capsule,new Vector3(x,2.50f+(2-Mathf.Abs(i-2))*.10f,-.19f),new Vector3(.20f,.26f,.24f),accent);
                spike.transform.localRotation=Quaternion.Euler(-25,0,(i-2)*15);
                Part(r,"Back ridge",PrimitiveType.Sphere,new Vector3(x,1.38f+(i%2)*.14f,-.51f),new Vector3(.30f,.43f,.29f),accent);
            }
            return r;
        }
        public static void Weapon(Transform model,int id)
        {
            var arm=model.Find("Right arm"); var w=Group(arm,"Weapon",new Vector3(0,-.45f,.12f));
            Part(w,"Grip",PrimitiveType.Capsule,new Vector3(0,0,.16f),new Vector3(.12f,.12f,.12f),new Color(.36f,.23f,.12f));
            Part(w,"Guard",PrimitiveType.Sphere,new Vector3(0,.035f,.28f),new Vector3(.37f,.12f,.12f),new Color(.82f,.59f,.21f));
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
