using System;
using System.Collections.Generic;
using UnityEngine;
using Random = System.Random;

namespace Claytopia
{
    public class PlatformMotion : MonoBehaviour
    {
        public Vector3 Origin, Axis;
        public float Speed, Span, Phase;
        public Vector3 Delta { get; private set; }
        void LateUpdate()
        {
            if (Time.timeScale==0) return;
            Vector3 before=transform.position;
            transform.position=Origin+Axis*Mathf.Sin(Time.time*Speed+Phase)*Span;
            Delta=transform.position-before;
        }
    }
    public class Pickup
    {
        public Transform Body; public int Kind; public float BaseY;
    }
    public class Hazard
    {
        public Transform Body; public Vector3 Origin; public float Range, Phase; public int Type;
    }
    public class Stage
    {
        public Transform Root, Portal;
        public readonly List<Pickup> Pickups=new();
        public readonly List<Hazard> Hazards=new();
        public readonly List<Vector3> EnemySpawns=new();
        public readonly List<Vector3> Checkpoints=new();
        public Vector3 Spawn, Arena;
        public int World, Level, RequiredGems;
        public bool Boss, ArenaOnly;
    }
    public static class WorldBuilder
    {
        static Color earth=new Color(.37f,.24f,.17f), gold=new Color(.92f,.67f,.19f);
        static Vector3 V(float x,float y,float z)=>new Vector3(x,y,z);
        public static Stage Build(int level,GameMode mode)
        {
            var s=new Stage{Root=new GameObject("Miniature world").transform, World=(level-1)/10,Level=level};
            int w=s.World, n=(level-1)%10;
            var rng=new Random(9137+level*131+(int)mode*10007);
            s.Boss=mode==GameMode.BossRush || (mode==GameMode.Story||mode==GameMode.TimeTrial)&&level%10==0;
            s.ArenaOnly=mode==GameMode.Survival||mode==GameMode.BossRush;
            s.RequiredGems=mode==GameMode.TreasureHunt?3:0;
            Color grass=Progress.Ground[w];
            Color sky=Progress.Sky[w];
            RenderSettings.fog=true; RenderSettings.fogColor=sky; RenderSettings.fogMode=FogMode.Linear; RenderSettings.fogStartDistance=24; RenderSettings.fogEndDistance=92;
            Camera.main.backgroundColor=sky;
            RenderSettings.ambientLight=Color.Lerp(new Color(.34f,.37f,.42f),sky,.20f);
            var ocean=ClayArt.Part(s.Root,"Distant clay sea",PrimitiveType.Cube,V(0,-7,35),V(180,1,180),Color.Lerp(sky,grass,.38f));
            if(s.ArenaOnly)
            {
                Island(s,V(0,0,0),V(22,1,22),grass,false,rng);
                s.Spawn=V(0,.6f,-6); s.Arena=V(0,.6f,1); s.Checkpoints.Add(s.Spawn);
                for(int i=0;i<8;i++){float angle=i*Mathf.PI/4; s.EnemySpawns.Add(V(Mathf.Sin(angle)*7,.6f,Mathf.Cos(angle)*7));}
                var arenaDecor=ClayArt.Group(s.Root,"Diorama architecture",Vector3.zero);ClayDressing.Arena(arenaDecor,grass,w,rng);arenaDecor.gameObject.AddComponent<ClayDecorBatch>().Make();
                for(int i=0;i<7;i++){float a=(i-3)*.62f;Decor(s,V(Mathf.Sin(a)*9.65f,.5f,Mathf.Cos(a)*9.65f),w,rng);}
                return s;
            }
            int count=mode==GameMode.Endless?12:7+n/2;
            Vector3 pos=Vector3.zero;
            for(int i=0;i<count;i++)
            {
                bool start=i==0, last=i==count-1, check=i%3==0;
                float width=start||last||check?8:6+(n%3);
                float depth=start?8:last?15:6.6f;
                if(!start)
                {
                    float gap=1.1f+n*.105f;
                    pos+=V(i%3==0? (float)(rng.NextDouble()-.5)*2: (float)(rng.NextDouble()-.5)*3.4f, check||last?0:(float)(rng.NextDouble()-.5)*.40f, (i==1?8:6.6f)*.5f+depth*.5f+gap);
                }
                bool moving=!start&&!last&&!check && i>1 && (i+n+w)%4==0;
                Transform island=Island(s,pos,V(width,1,depth),grass,moving,rng);
                Vector3 center=V(pos.x,pos.y+.5f,pos.z);
                if(start){s.Spawn=center+V(0,.1f,-1.2f);s.Checkpoints.Add(s.Spawn);}
                else if(check||last) s.Checkpoints.Add(center+V(0,.1f,-depth*.30f));
                for(int c=0;c<3;c++) Coin(s,island,V((c-1)*1.35f,1.15f,(c-1)*.8f),0);
                if(i>0&&!last&&!moving)
                {
                    if((i+n)%2==0 || w>=5)s.EnemySpawns.Add(center+V(-1,.1f,.8f));
                    if((i+w)%3==1 && i>1) HazardAt(s,center+V(0,.55f,0),w%3);
                    if((i+n)%4==0)Coin(s,island,V(2.1f,1.2f,-1.4f),1+(i+w)%3);

                }
                if(mode==GameMode.TreasureHunt && (i==1||i==3||i==5)) Coin(s,island,V(-2,1.3f,1.5f),4);
                if(!moving)
                {
                    Decor(s,center+V(width*.40f,0,depth*.24f),w,rng);
                    if(!start)Decor(s,center+V(-width*.39f,0,-depth*.12f),w,rng);
                }
                if(last)
                {
                    s.Arena=center+V(0,.1f,1.3f);
                    s.Portal=ClayArt.Group(s.Root,"Crystal gate",center+V(0,0,depth*.34f));
                    ClayArt.Part(s.Portal,"Pedestal",PrimitiveType.Cylinder,V(0,.15f,0),V(2.3f,.15f,1.6f),earth);
                    for(int k=0;k<9;k++){float a=k*Mathf.PI/8;ClayArt.Part(s.Portal,"Clay arch",PrimitiveType.Sphere,V(Mathf.Cos(a)*1.3f,Mathf.Sin(a)*2.0f+.45f,0),V(.6f,.68f,.65f),gold);}
                    ClayArt.Part(s.Portal,"Crystal",PrimitiveType.Sphere,V(0,1.25f,0),V(.58f,1.05f,.58f),new Color(.39f,1,.84f));
                }
            }
            // Distant miniature clay hills, clouds and stars are purely decorative.
            for(int i=0;i<17;i++)
            {
                float x=(i%2==0?-1:1)*(10+rng.Next(7,23)),z=rng.Next(0,95);
                ClayArt.Part(s.Root,"Backdrop island",PrimitiveType.Sphere,V(x,-3,z),V(5+rng.Next(6),4+rng.Next(4),6),Color.Lerp(grass,earth,.4f));
                if(i%2==0)ClayArt.Part(s.Root,"Clay cloud",PrimitiveType.Sphere,V(x,8+rng.Next(5),z),V(5,1.8f,2),Color.Lerp(sky,Color.white,.7f));
            }
            return s;
        }
        static Transform Island(Stage s,Vector3 pos,Vector3 size,Color color,bool moving,Random rng)
        {
            var t=ClayArt.Group(s.Root,"Hand pressed island",pos);
            ClayArt.Part(t,"Clay base",PrimitiveType.Sphere,V(0,-1.19f,0),V(size.x+.18f,2.9f,size.z+.22f),earth);
            ClayArt.Part(t,"Terracotta seam",PrimitiveType.Cube,V(0,-.48f,0),V(size.x+.10f,.40f,size.z+.13f),new Color(.54f,.35f,.22f));
            ClayArt.Part(t,"Clay strata",PrimitiveType.Cube,V(0,-.82f,0),V(size.x*.92f,.33f,size.z*.92f),new Color(.43f,.28f,.21f));
            var top=ClayArt.Part(t,"Walkable surface",PrimitiveType.Cube,V(0,0,0),size,color,true);
            ClayArt.Part(t,"Rounded turf edge",PrimitiveType.Cube,V(0,-.05f,0),V(size.x+.10f,.83f,size.z+.10f),Color.Lerp(color,earth,.10f));
            var dressing=ClayArt.Group(t,"Island dressing",Vector3.zero);ClayDressing.Island(dressing,size,color,s.World,rng);dressing.gameObject.AddComponent<ClayDecorBatch>().Make();
            if(moving){var m=t.gameObject.AddComponent<PlatformMotion>();m.Origin=pos;m.Axis=Vector3.right;m.Span=.85f;m.Speed=1.1f+(float)rng.NextDouble()*.4f;}
            return t;
        }
        static void Coin(Stage s,Transform island,Vector3 local,int kind)
        {
            Color color=kind==0?gold:kind==1?new Color(1,.35f,.41f):kind==2?new Color(.28f,.85f,1):kind==3?new Color(.8f,.42f,1):new Color(.49f,1,.63f);
            var b=ClayArt.Part(island,kind==0?"Coin":"Power crystal",kind==0?PrimitiveType.Cylinder:PrimitiveType.Sphere,local,kind==0?V(.48f,.07f,.48f):V(.48f,.72f,.48f),color).transform;
            if(kind==0) b.localRotation=Quaternion.Euler(90,0,0);
            s.Pickups.Add(new Pickup{Body=b,Kind=kind,BaseY=local.y});
        }
        static void HazardAt(Stage s,Vector3 pos,int type)
        {
            var b=ClayArt.Part(s.Root,"Moving hazard",PrimitiveType.Sphere,pos,V(.9f,.9f,.9f),new Color(.92f,.22f,.16f)).transform;
            s.Hazards.Add(new Hazard{Body=b,Origin=pos,Range=1.9f,Type=type,Phase=pos.z});
        }
        static void Decor(Stage s,Vector3 pos,int world,Random r)
        {
            var root=ClayArt.Group(s.Root,"Handmade scenery",pos);
            Color c=Progress.Ground[world]; float h=1.4f+(float)r.NextDouble();
            switch(world)
            {
                case 0: case 7:
                    ClayDressing.Tree(root,c,rng,true);
                    ClayDressing.Mushroom(ClayArt.Group(root,"Forest mushroom",V(.48f,0,-.56f)),new Color(.75f,.29f,.20f),.70f);
                    break;
                case 1: case 2: case 9:
                    for(int i=0;i<3;i++)ClayArt.Part(root,"Mineral",PrimitiveType.Capsule,V((i-1)*.32f,.65f,0),V(.38f,h*.52f,.38f),Color.Lerp(c,world==1?new Color(1,.35f,.06f):Color.white,.55f)).transform.localRotation=Quaternion.Euler(0,0,(i-1)*20);
                    break;
                case 3:
                    for(int i=0;i<3;i++)ClayArt.Part(root,"Weathered ruin",PrimitiveType.Cube,V(0,.22f+i*.35f,0),V(1.3f-i*.3f,.35f,1.3f-i*.3f),Color.Lerp(c,earth,.15f));
                    break;
                case 4:
                    for(int i=0;i<5;i++)ClayArt.Part(root,"Coral branch",PrimitiveType.Capsule,V((i-2)*.15f,.55f,0),V(.22f,h*.35f,.22f),new Color(.95f,.40f,.48f)).transform.localRotation=Quaternion.Euler(0,0,(i-2)*14);
                    break;
                case 5:
                    ClayArt.Part(root,"Lantern post",PrimitiveType.Capsule,V(0,.7f,0),V(.16f,.8f,.16f),earth);
                    ClayArt.Part(root,"Lantern",PrimitiveType.Sphere,V(0,1.55f,0),V(.55f,.65f,.55f),gold);
                    break;
                case 6:
                    ClayArt.Part(root,"Candy stem",PrimitiveType.Capsule,V(0,.75f,0),V(.20f,.8f,.20f),Color.white);
                    ClayArt.Part(root,"Lollipop",PrimitiveType.Sphere,V(0,1.65f,0),V(1.0f,1.0f,.38f),new Color(.98f,.29f,.52f));
                    ClayArt.Part(root,"Candy swirl",PrimitiveType.Sphere,V(0,1.65f,.19f),V(.5f,.5f,.08f),Color.white);
                    break;
                case 8:
                    for(int i=0;i<3;i++)ClayArt.Part(root,"Cloud puff",PrimitiveType.Sphere,V((i-1)*.4f,.5f,0),V(1,.85f,1),Color.white);
                    break;
            }
            root.gameObject.AddComponent<ClayDecorBatch>().Make();
        }
    }
}
