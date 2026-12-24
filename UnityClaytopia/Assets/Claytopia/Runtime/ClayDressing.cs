using System;
using System.Collections.Generic;
using UnityEngine.Rendering;
using UnityEngine;
using Random=System.Random;
namespace Claytopia
{
    // The decorative mesh batches are owned by their stage, including moving-island decorations.
    public sealed class ClayDecorBatch : MonoBehaviour
    {
        readonly List<Mesh> owned=new();
        public void Make()
        {
            var batches=new Dictionary<Material,List<CombineInstance>>();
            foreach(var f in GetComponentsInChildren<MeshFilter>(true))
            {
                var render=f.GetComponent<MeshRenderer>();
                if(render==null||!render.enabled||f.sharedMesh==null||!f.sharedMesh.isReadable||render.sharedMaterial==null)continue;
                if(!batches.TryGetValue(render.sharedMaterial,out var list)){list=new List<CombineInstance>();batches.Add(render.sharedMaterial,list);}
                list.Add(new CombineInstance{mesh=f.sharedMesh,transform=transform.worldToLocalMatrix*f.transform.localToWorldMatrix});
                render.enabled=false;
            }
            foreach(var entry in batches)
            {
                var mesh=new Mesh{name="Combined miniature details",indexFormat=IndexFormat.UInt32};
                mesh.CombineMeshes(entry.Value.ToArray(),true,true);
                owned.Add(mesh);
                var go=new GameObject("Batched clay "+entry.Key.name);go.transform.SetParent(transform,false);
                go.AddComponent<MeshFilter>().sharedMesh=mesh;go.AddComponent<MeshRenderer>().sharedMaterial=entry.Key;
            }
        }
        void OnDestroy(){foreach(var m in owned)if(m!=null)Destroy(m);}
    }
    public static class ClayDressing
    {
        static readonly Color Bark=new Color(.37f,.22f,.15f), Moss=new Color(.26f,.43f,.23f), Fern=new Color(.38f,.53f,.26f);
        static readonly Color Stone=new Color(.50f,.47f,.38f), Cream=new Color(.95f,.80f,.52f);
        static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
        static GameObject Blob(Transform p,string name,Vector3 pos,Vector3 size,Color color)=>ClayArt.Part(p,name,PrimitiveType.Sphere,pos,size,color);
        static GameObject Slab(Transform p,string name,Vector3 pos,Vector3 size,Color color)=>ClayArt.Part(p,name,PrimitiveType.Cube,pos,size,color);
        public static void Twig(Transform p,string name,Vector3 a,Vector3 b,float radius,Color color)
        {
            var d=b-a;
            var o=ClayArt.Part(p,name,PrimitiveType.Capsule,(a+b)*.5f,V(radius,d.magnitude*.5f+radius*.2f,radius),color);
            o.transform.localRotation=Quaternion.FromToRotation(Vector3.up,d.normalized);
        }
        public static void Tree(Transform root,Color theme,Random rng,bool large=true)
        {
            float h=large?2.4f+(float)rng.NextDouble()*.8f:1.6f;
            root.localRotation=Quaternion.Euler(0,rng.Next(0,360),0);
            Twig(root,"Twisted hand rolled trunk",V(0,0,0),V(-.13f,h*.47f,.04f),.43f,Bark);
            Twig(root,"Trunk crown",V(-.13f,h*.39f,.04f),V(.05f,h*.82f,0),.37f,Bark);
            for(int j=0;j<4;j++)
            {
                float a=j*Mathf.PI*.5f+.25f;
                Vector3 end=V(Mathf.Cos(a)*.71f,h*(.72f+j*.045f),Mathf.Sin(a)*.71f);
                Twig(root,"Branch",V(0,h*.40f,0),end,.22f,Bark);
                var c=Color.Lerp(theme,j%2==0?Moss:Fern,.5f);
                Blob(root,"Rolled foliage "+j,end+V(0,.24f,0),V(1.35f,1.26f,1.30f),c);
                Blob(root,"Leaf clump",end+V(.15f,.69f,.14f),V(.86f,.8f,.84f),Color.Lerp(c,Cream,.14f));
                if(j%2==0)Blob(root,"Berry",end+V(.23f,-.04f,-.42f),V(.14f,.16f,.14f),new Color(.76f,.29f,.16f));
                Twig(root,"Root",V(0,.16f,0),V(Mathf.Cos(a)*.61f,.025f,Mathf.Sin(a)*.61f),.19f,Bark);
            }
            Blob(root,"Tree top",V(0,h+.12f,0),V(1.28f,1.24f,1.25f),Color.Lerp(theme,Fern,.55f));
            // Camera-only blocker (the avatar's collision layer ignores this layer).
            var blocker=ClayArt.Group(root,"Camera foliage volume",V(0,h*.73f,0)).gameObject;
            blocker.layer=9;var collider=blocker.AddComponent<SphereCollider>();collider.radius=.95f;
        }
        public static void Mushroom(Transform root,Color cap,float scale)
        {
            root.localScale=Vector3.one*scale;
            Twig(root,"Mushroom stem",V(0,0,0),V(.04f,.52f,0),.24f,Cream);
            Blob(root,"Mushroom gills",V(.04f,.48f,0),V(.86f,.18f,.78f),new Color(.83f,.68f,.45f));
            Blob(root,"Mushroom cap",V(.04f,.64f,0),V(.91f,.48f,.85f),cap);
            for(int j=0;j<4;j++){float a=j*1.57f+.3f;Blob(root,"Speck",V(.04f+Mathf.Sin(a)*.27f,.81f,Mathf.Cos(a)*.26f),V(.12f,.06f,.11f),Cream);}
        }
        public static void Grass(Transform p,Vector3 pos,Color c,int variant)
        {
            var t=ClayArt.Group(p,"Sculpted sprig",pos);
            for(int j=0;j<3;j++)
            {
                var o=Blob(t,"Blade",V((j-1)*.09f,.13f+j*.025f,0),V(.10f,.29f+j*.025f,.075f),Color.Lerp(c,Fern,(j+1)*.19f));
                o.transform.localRotation=Quaternion.Euler(15*variant,variant*51,(1-j)*23);
            }
            if(variant%4==0)
            {
                var f=ClayArt.Group(t,"Wild flower",V(0,.34f,0));
                for(int j=0;j<5;j++){float a=j*Mathf.PI*2/5;Blob(f,"Petal",V(Mathf.Cos(a)*.083f+0,.015f,Mathf.Sin(a)*.083f),V(.11f,.08f,.11f),Cream);}
                Blob(f,"Pollen",V(0,.04f,0),V(.115f,.07f,.115f),new Color(.92f,.55f,.15f));
            }
        }
        public static void Island(Transform t,Vector3 size,Color c,int w,Random rng)
        {
            // A layered miniature slab, inset earthy bank, pebble trail, tufts and edge details.
            float width=size.x,depth=size.z;
            Color turf=Color.Lerp(c,new Color(.27f,.37f,.22f),.12f);
            Color path=Color.Lerp(new Color(.60f,.46f,.31f),c,.18f);
            bool arena=width>12;
            int rows=arena?12:Mathf.Max(3,Mathf.RoundToInt(depth/1.45f));
            for(int j=0;j<rows;j++)
            {
                float z=-depth*.42f+j*depth*.84f/(rows-1);
                float x=Mathf.Sin(j*.7f)*.35f;
                var o=Blob(t,"Pressed pathway pebble",V(x,.505f,z),V(arena?2.3f:1.35f,.075f,1.2f),Color.Lerp(path,Cream,(j%3)*.065f));
                o.transform.localRotation=Quaternion.Euler(0,rng.Next(-20,20),0);
            }
            for(int side=-1;side<=1;side+=2)
            {
                int count=arena?12:5;
                for(int j=0;j<count;j++)
                {
                    float z=-depth*.42f+j*depth*.84f/Mathf.Max(1,count-1);
                    float x=side*(width*.43f-(float)rng.NextDouble()*.4f);
                    float k=.65f+(float)rng.NextDouble()*.45f;
                    Blob(t,"Weathered edge stones",V(x,.40f,z),V(.65f*k,.42f*k,.72f*k),Color.Lerp(Stone,c,.35f));
                    if(w==0||w==7||w==5)
                    {
                        Grass(t,V(x-side*.32f,.50f,z+.26f),turf,j+side+1);
                        if(j%3==0)Mushroom(ClayArt.Group(t,"Tiny fungus patch",V(x-side*.65f,.50f,z-.26f)),new Color(.76f,.33f,.23f),.46f);
                    }
                    else Blob(t,"Mineral nodule",V(x-side*.28f,.59f,z+.3f),V(.38f,.28f,.40f),Color.Lerp(c,Cream,.45f));
                }
            }
        }
        public static void Arena(Transform root,Color ground,int world,Random rng)
        {
            var ring=ClayArt.Group(root,"Ancient guardian court",V(0,.51f,0));
            Color sandstone=Color.Lerp(new Color(.57f,.49f,.40f),ground,.20f);
            for(int j=0;j<28;j++)
            {
                float a=j*Mathf.PI*2/28;
                float radius=6.8f;
                var p=Slab(ring,"Handmade ring paver",V(Mathf.Sin(a)*radius,.035f,Mathf.Cos(a)*radius),V(1.38f,.08f,.75f),Color.Lerp(sandstone,Cream,(j%3)*.065f));
                p.transform.localRotation=Quaternion.Euler(0,a*Mathf.Rad2Deg,0);
            }
            for(int j=0;j<6;j++)
            {
                float a=(j-2.5f)*.43f;
                float x=Mathf.Sin(a)*9.8f,z=Mathf.Cos(a)*9.8f;
                var col=ClayArt.Group(root,"Battered shrine pillar",V(x,.52f,z));
                for(int k=0;k<3;k++)Slab(col,"Rolled clay masonry",V((k%2)*.06f,.36f+k*.63f,0),V(.85f-k*.06f,.65f,.84f-k*.04f),sandstone);
                Slab(col,"Crown stone",V(0,2.33f,0),V(1.04f,.32f,.94f),Color.Lerp(sandstone,Cream,.18f));
                Blob(col,"Rune jewel",V(0,1.51f,-.45f),V(.27f,.40f,.12f),Color.Lerp(ground,Cream,.30f));
            }
            // A miniature diorama beyond the arena; nothing tall between spawn and initial camera.
            for(int j=0;j<12;j++)
            {
                float a=j*Mathf.PI*2/12, x=Mathf.Sin(a)*16.5f,z=Mathf.Cos(a)*16.5f;
                Blob(root,"Distant island",V(x,-3,z),V(9,5,7),Color.Lerp(ground,Bark,.39f));
                if(world==0||world==7||world==5)
                {
                    var t=ClayArt.Group(root,"Backdrop grove",V(x,-.55f,z));Tree(t,ground,rng,true);
                }
                else Blob(root,"Distant sculpted hill",V(x,-.50f,z),V(4,5,4),Color.Lerp(ground,Cream,.24f));
            }
        }
    }
}
