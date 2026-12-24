using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Claytopia
{
    public class Enemy
    {
        public Transform Body, Model, Tell;
        public Vector3 Anchor;
        public float HP, Max, Clock, Stun, Radius, Speed;
        public int State, Phase;
        public bool Boss, Dead;
    }
    public class Orb
    {
        public Transform Body; public Vector3 Velocity; public float Life;
    }
    public sealed class AdventureGame : MonoBehaviour
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Bootstrap()
        {
            if (FindAnyObjectByType<AdventureGame>()==null) new GameObject("Claytopia adventure").AddComponent<AdventureGame>();
        }
        enum ScreenState { Home, Levels, Wardrobe, Settings, Missions, Playing, Pause, Result, Story }
        ScreenState screen=ScreenState.Home;
        GameMode mode=GameMode.Story;
        Stage stage;
        readonly List<Enemy> enemies=new();
        readonly List<Orb> orbs=new();
        Transform player, model, pet, sun;
        CharacterController controller;
        Camera cam;
        float yaw, pitch=25, zoom=8.5f, vSpeed, attack, attackCooldown, dodge, dodgeCooldown, shield, haste, hitCooldown, elapsed, petClock, nextWave;
        int hp, maxHP, jumps, checkpoint, gems, runCoins, level=1, wave=1, combo, lastStars;
        bool win, jumpPressed, attackPressed, heavyPressed, dodgePressed, skillPressed, block, cameraReady;
        Vector3 dodgeDirection;
        string message="";
        float messageEnd;
        Vector2 levelScroll, wardrobeScroll;
        int wardrobeTab;
        GUIStyle title, text, small, button, panel, stat;
        Texture2D guiPanel, guiButton;
        const float W=1000,H=560;
        void Awake()
        {
            Progress.Load();
            Application.targetFrameRate=60;
            QualitySettings.vSyncCount=0;
            Screen.orientation=ScreenOrientation.LandscapeLeft;
            cam=Camera.main;
            if(cam==null){var o=new GameObject("Cinematic camera");o.tag="MainCamera";cam=o.AddComponent<Camera>();o.AddComponent<AudioListener>();}
            cam.clearFlags=CameraClearFlags.SolidColor;cam.fieldOfView=54;cam.nearClipPlane=.12f;cam.farClipPlane=140;
            var l=new GameObject("Miniature studio sunlight");sun=l.transform;sun.rotation=Quaternion.Euler(44,-38,0);
            var light=l.AddComponent<Light>();light.type=LightType.Directional;light.color=new Color(1,.86f,.68f);light.intensity=1.05f;light.shadows=LightShadows.Soft;light.shadowStrength=.83f;light.shadowBias=.08f;light.shadowNormalBias=.28f;
            var fill=new GameObject("Cool bounce");fill.transform.rotation=Quaternion.Euler(24,140,0);
            var bounce=fill.AddComponent<Light>();bounce.type=LightType.Directional;bounce.color=new Color(.64f,.77f,.91f);bounce.intensity=.27f;bounce.shadows=LightShadows.None;
            Physics.IgnoreLayerCollision(0,9,true);
            RenderSettings.ambientMode=AmbientMode.Flat;ApplyQuality();
            StartLevel(Progress.Data.unlocked,GameMode.Story,false);
            Change(ScreenState.Home);
        }
        void ApplyQuality()
        {
            int q=Progress.Data.quality;
            QualitySettings.antiAliasing=q==0?0:q==1?2:4;
            QualitySettings.shadowDistance=q==0?0:q==1?32:65;
            QualitySettings.shadows=q==0?UnityEngine.ShadowQuality.Disable:UnityEngine.ShadowQuality.All;
            Application.targetFrameRate=q==0?30:60;
            if(sun!=null)sun.GetComponent<Light>().shadows=q==0?LightShadows.None:LightShadows.Soft;
            if(GraphicsSettings.currentRenderPipeline is UniversalRenderPipelineAsset urp)
            {
                urp.renderScale=q==0 ? .7f:q==1 ? .85f:1f;
                urp.msaaSampleCount=q==0?1:q==1?2:4;
                urp.shadowDistance=q==0?0:q==1?30:55;
            }
        }
        void Change(ScreenState state)
        {
            screen=state;Time.timeScale=state==ScreenState.Playing?1:0;
            jumpPressed=attackPressed=heavyPressed=dodgePressed=skillPressed=false;
        }
        void StartLevel(int chosen,GameMode chosenMode,bool intro=true)
        {
            Time.timeScale=1;
            if(stage!=null){stage.Root.gameObject.SetActive(false);Destroy(stage.Root.gameObject);}
            enemies.Clear();orbs.Clear();mode=chosenMode;level=Mathf.Clamp(chosen,1,100);
            if(mode==GameMode.BossRush)level=10;
            stage=WorldBuilder.Build(level,mode);
            player=ClayArt.Group(stage.Root,"Player",stage.Spawn);
            controller=player.gameObject.AddComponent<CharacterController>();controller.height=1.95f;controller.radius=.36f;controller.center=new Vector3(0,.99f,0);controller.stepOffset=.26f;
            model=ClayArt.Character(player,Progress.Clothes[Progress.Data.outfit],Progress.Data.hero);ClayArt.Weapon(model,Progress.Data.weapon);
            if(Progress.Data.pet>0)
            {
                pet=ClayArt.Group(stage.Root,"Companion",stage.Spawn+Vector3.left);
                Color c=Progress.Clothes[Progress.Data.pet%Progress.Clothes.Length];
                ClayArt.Part(pet,"Pet body",PrimitiveType.Sphere,new Vector3(0,.35f,0),new Vector3(.68f,.55f,.62f),c);
                ClayArt.Part(pet,"Pet head",PrimitiveType.Sphere,new Vector3(0,.7f,.18f),new Vector3(.65f,.58f,.60f),c);
                for(int i=-1;i<=1;i+=2)
                {
                    ClayArt.Part(pet,"Ear",PrimitiveType.Capsule,new Vector3(i*.22f,.98f,.1f),new Vector3(.18f,.19f,.18f),c);
                    ClayArt.Part(pet,"Eye",PrimitiveType.Sphere,new Vector3(i*.14f,.75f,.44f),new Vector3(.13f,.15f,.08f),Color.black);
                }
            } else pet=null;
            maxHP=Progress.Data.hero==5?7:5;hp=maxHP;
            yaw=0;pitch=25;zoom=8.5f;cameraReady=false;vSpeed=-2;jumps=0;checkpoint=0;gems=runCoins=combo=0;
            attack=attackCooldown=dodge=dodgeCooldown=shield=haste=hitCooldown=elapsed=petClock=nextWave=0;
            wave=1;lastStars=0;win=false;message="";
            if(stage.ArenaOnly)SpawnWave();
            else {foreach(var p in stage.EnemySpawns) Spawn(p,false); if(stage.Boss)Spawn(stage.Arena,true);}
            CameraTick(1);Change(intro&&mode==GameMode.Story?ScreenState.Story:ScreenState.Playing);
        }
        void SpawnWave()
        {
            if(mode==GameMode.BossRush){Spawn(stage.Arena,true);return;}
            int count=Mathf.Min(2+wave,8);
            for(int i=0;i<count;i++)Spawn(stage.EnemySpawns[i],false);
        }
        void Spawn(Vector3 pos,bool boss)
        {
            var p=ClayArt.Group(stage.Root,boss?Progress.Bosses[stage.World]:"Mischief creature",pos);
            float scale=boss?1.40f:.76f+stage.World*.021f;
            var m=ClayArt.Character(p,Color.Lerp(Progress.Ground[stage.World],new Color(.77f,.24f,.28f),.65f),1,true,boss,stage.World);m.localScale=Vector3.one*scale;
            var tell=ClayArt.Part(p,"Attack warning",PrimitiveType.Cylinder,new Vector3(0,.035f,0),new Vector3(boss?4.2f:2.6f,.025f,boss?4.2f:2.6f),new Color(.96f,.37f,.12f)).transform;
            tell.gameObject.SetActive(false);
            float vitality=boss?32+stage.World*5+wave*2:3+stage.World*.45f+wave*.35f;
            enemies.Add(new Enemy{Body=p,Model=m,Tell=tell,Anchor=pos,HP=vitality,Max=vitality,Boss=boss,Speed=boss?1.9f:2.1f+stage.World*.12f,Radius=boss?2.65f:1.65f,Clock=.3f});
        }
        void Update()
        {
            if(screen!=ScreenState.Playing)
            {
                if(Input.GetKeyDown(KeyCode.Escape)&&screen==ScreenState.Pause)Change(ScreenState.Playing);
                return;
            }
            if(Input.GetKeyDown(KeyCode.Escape)){Change(ScreenState.Pause);return;}
            float dt=Time.deltaTime;if(dt<=0)return;
            elapsed+=dt;attack=Mathf.Max(0,attack-dt);attackCooldown-=dt;dodgeCooldown-=dt;shield-=dt;haste-=dt;hitCooldown-=dt;
            var input=ReadControls();
            PlayerTick(input,dt);
            if(screen!=ScreenState.Playing)return;
            EnemyTick(dt);if(screen!=ScreenState.Playing)return;
            OrbTick(dt);HazardTick(dt);if(screen!=ScreenState.Playing)return;PickupTick(dt);PetTick(dt);
            if(mode==GameMode.TimeTrial && elapsed>100+(level%10)*5){End(false);return;}
            for(int i=checkpoint+1;i<stage.Checkpoints.Count;i++)
                if(Vector3.Distance(player.position,stage.Checkpoints[i])<2f) {checkpoint=i;Notify("Checkpoint!");}
            if(stage.ArenaOnly && enemies.TrueForAll(e=>e.Dead))
            {
                nextWave+=dt;if(nextWave>1.2f)
                {
                    foreach(var old in enemies)Destroy(old.Body.gameObject);enemies.Clear();
                    if(mode==GameMode.BossRush)
                    {
                        Progress.Data.bestBossRush=Mathf.Max(Progress.Data.bestBossRush,wave);Progress.Save();
                        if(wave==10){End(true);return;}
                        wave++;stage.World=wave-1;SpawnWave();hp=Mathf.Min(maxHP,hp+2);
                    }
                    else {Progress.Data.bestSurvival=Mathf.Max(Progress.Data.bestSurvival,wave);Progress.Save();wave++;SpawnWave();hp=Mathf.Min(maxHP,hp+1);}
                    nextWave=0;
                }
            }
            if(stage.Portal!=null && Vector3.Distance(player.position,stage.Portal.position)<1.5f)
            {
                if(stage.Boss && enemies.Exists(e=>e.Boss&&!e.Dead)) Notify("Defeat the guardian first!");
                else if(gems<stage.RequiredGems)Notify("Find all three emeralds before exiting.");
                else if(mode==GameMode.Endless)
                {
                    int next=level==100?1:level+1;float savedElapsed=elapsed;int savedWave=wave+1;
                    Progress.Data.bestEndless=Mathf.Max(Progress.Data.bestEndless,wave);Progress.Save();
                    StartLevel(next,mode,false);wave=savedWave;elapsed=savedElapsed;
                } else End(true);
            }
        }
        void LateUpdate(){if(screen==ScreenState.Playing)CameraTick(Time.deltaTime);}
        Vector2 ReadControls()
        {
            Vector2 axis=new Vector2((Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow)?1:0)-(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow)?1:0),
                (Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow)?1:0)-(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow)?1:0));
            jumpPressed|=Input.GetKeyDown(KeyCode.Space);attackPressed|=Input.GetKeyDown(KeyCode.F);heavyPressed|=Input.GetKeyDown(KeyCode.G);
            dodgePressed|=Input.GetKeyDown(KeyCode.Q);skillPressed|=Input.GetKeyDown(KeyCode.E);block=Input.GetKey(KeyCode.LeftControl);
            if(Input.GetMouseButton(1)){yaw+=Input.GetAxisRaw("Mouse X")*4;pitch=Mathf.Clamp(pitch-Input.GetAxisRaw("Mouse Y")*3,6,55);}
            zoom=Mathf.Clamp(zoom-Input.mouseScrollDelta.y*.65f,4,11);
            for(int i=0;i<Input.touchCount;i++)
            {
                var t=Input.GetTouch(i);Vector2 p=new Vector2(t.position.x/Screen.width*W,(Screen.height-t.position.y)/Screen.height*H);
                if(p.x<250&&p.y>300){axis=Vector2.ClampMagnitude(new Vector2((p.x-125)/68,(440-p.y)/68),1);}
                else if(p.x>650&&p.y>350)
                {
                    if(p.y<415){if(p.x>820)block=true;else if(t.phase==TouchPhase.Began)heavyPressed=true;}
                    else if(t.phase==TouchPhase.Began)
                    {
                        if(p.x>=900)jumpPressed=true;else if(p.x>=818)attackPressed=true;else if(p.x>=736)dodgePressed=true;else skillPressed=true;
                    }
                }
                else if(p.x>360&&p.y>90&&t.phase==TouchPhase.Moved){yaw+=t.deltaPosition.x/Screen.width*240;pitch=Mathf.Clamp(pitch-t.deltaPosition.y/Screen.height*120,6,55);}
            }
            return Vector2.ClampMagnitude(axis,1);
        }
        void PlayerTick(Vector2 input,float dt)
        {
            bool grounded=controller.isGrounded;
            if(Physics.Raycast(player.position+Vector3.up*.25f,Vector3.down,out var ground,.7f,1<<8))
            {
                if(ground.distance<.42f)grounded=true;
                var moving=ground.collider.GetComponentInParent<PlatformMotion>();
                if(grounded&&moving!=null)controller.Move(moving.Delta);
            }
            if(grounded&&vSpeed<0){vSpeed=-2;jumps=0;}
            if(jumpPressed&&jumps<2){vSpeed=grounded?8.5f:7.1f;jumps=grounded?1:2;}jumpPressed=false;
            float speed=(Progress.Data.hero==2?7.3f:6.1f)*(haste>0?1.35f:1)*(Input.GetKey(KeyCode.LeftShift)?1.22f:1)*(block ? .55f:1);
            Vector3 move=Quaternion.Euler(0,yaw,0)*new Vector3(input.x,0,input.y);
            if(dodgePressed&&dodgeCooldown<=0){dodge=.25f;dodgeCooldown=1.05f;dodgeDirection=move.sqrMagnitude>.01f?move.normalized:player.forward;}dodgePressed=false;
            if(dodge>0){dodge-=dt;move=dodgeDirection;speed=13f;}
            if(move.sqrMagnitude>.015f)player.rotation=Quaternion.Slerp(player.rotation,Quaternion.LookRotation(move),dt*15);
            vSpeed-=24*dt;controller.Move((move*speed+Vector3.up*vSpeed)*dt);
            if(player.position.y < -6){Damage(1,true);if(screen==ScreenState.Playing){controller.enabled=false;player.position=stage.Checkpoints[checkpoint];controller.enabled=true;vSpeed=-2;}return;}
            if((attackPressed||heavyPressed||skillPressed)&&attackCooldown<=0)
            {
                bool heavy=heavyPressed, skill=skillPressed;
                combo=heavy||skill?0:(combo+1)%3;
                attack=.38f;attackCooldown=heavy ? .85f:skill?1.3f:.34f;
                float reach=skill?4.7f:heavy?2.75f:2.15f;
                float dmg=(heavy?4:skill?5:1.8f+combo*.5f)+Progress.Data.weapon*.42f+(Progress.Data.hero==1&&skill?1.5f:0);
                if(Progress.Data.hero==3&&skill)shield=2.5f;
                if(Progress.Data.hero==4&&skill)haste=4;
                foreach(var e in enemies)if(!e.Dead&&Vector3.Distance(player.position,e.Body.position)<reach+(e.Boss ? .8f:0))Hit(e,dmg);
            }
            attackPressed=heavyPressed=skillPressed=false;
            ClayArt.Pose(model,move.magnitude*speed,attack/.38f,Time.time,!grounded);
        }
        void EnemyTick(float dt)
        {
            foreach(var e in enemies)
            {
                if(screen!=ScreenState.Playing)break;
                if(e.Dead)continue;
                if(e.Tell.gameObject.activeSelf)
                {
                    float extent=e.Radius*2*(e.Boss?1+e.Phase*.09f:1);
                    e.Tell.localScale=new Vector3(extent,.026f,extent);
                }
                float d=Vector3.Distance(player.position,e.Body.position);
                if(d>16){e.Tell.gameObject.SetActive(false);continue;}
                e.Phase=e.HP<e.Max*.33f?2:e.HP<e.Max*.67f?1:0;
                if(e.Stun>0){e.Stun-=dt;e.Tell.gameObject.SetActive(false);continue;}
                Vector3 dir=player.position-e.Body.position;dir.y=0;
                if(dir.sqrMagnitude>.05f)e.Body.rotation=Quaternion.Slerp(e.Body.rotation,Quaternion.LookRotation(dir),dt*7);
                e.Clock-=dt;
                if(e.State==0)
                {
                    e.Tell.gameObject.SetActive(false);
                    if(d>e.Radius*.78f)
                    {
                        Vector3 next=e.Body.position+dir.normalized*e.Speed*(1+e.Phase*.23f)*dt;
                        float leash=stage.ArenaOnly?9:e.Boss?3.2f:2.3f;
                        if(Vector3.Distance(next,e.Anchor)<leash && Physics.Raycast(next+Vector3.up,Vector3.down,2,1<<8))e.Body.position=next;
                        ClayArt.Pose(e.Model,e.Speed,0,Time.time,false);
                    }
                    else if(e.Clock<=0){e.State=1;e.Clock=e.Boss ? .83f-e.Phase*.16f:.65f;e.Tell.gameObject.SetActive(true);}
                }
                else if(e.State==1&&e.Clock<=0)
                {
                    e.State=2;e.Clock=e.Boss ? .65f:.48f;e.Tell.gameObject.SetActive(false);
                    if(e.Boss&&e.Phase>=1)FireOrbs(e,dir);
                    if(d<e.Radius+(e.Boss?e.Phase*.45f:0)&&Mathf.Abs(player.position.y-e.Body.position.y)<1.2f)Damage(e.Boss&&e.Phase==2?2:1,false);
                }
                else if(e.State==2){ClayArt.Pose(e.Model,0,Mathf.Clamp01(e.Clock/.65f),Time.time,false);if(e.Clock<=0){e.State=0;e.Clock=e.Boss ? .9f-e.Phase*.18f:.65f;}}
            }
        }
        void FireOrbs(Enemy e,Vector3 direction)
        {
            int count=e.Phase==2?7:3;
            for(int i=0;i<count;i++)
            {
                Vector3 dir=Quaternion.Euler(0,(i-(count-1)*.5f)*(e.Phase==2?28:18),0)*(direction.sqrMagnitude>.01f?direction.normalized:e.Body.forward);
                var b=ClayArt.Part(stage.Root,"Guardian spell",PrimitiveType.Sphere,e.Body.position+Vector3.up*.65f+dir*.8f,Vector3.one*.46f,Progress.Clothes[(stage.World+2)%Progress.Clothes.Length]).transform;
                orbs.Add(new Orb{Body=b,Velocity=dir*(5.2f+e.Phase),Life=2.3f});
            }
        }
        void OrbTick(float dt)
        {
            for(int i=orbs.Count-1;i>=0;i--)
            {
                var o=orbs[i];o.Body.position+=o.Velocity*dt;o.Life-=dt;
                bool hit=Vector3.Distance(o.Body.position,player.position+Vector3.up*.6f)<.66f;
                if(hit)Damage(1,false);
                if(hit||o.Life<=0){Destroy(o.Body.gameObject);orbs.RemoveAt(i);}
            }
        }
        void Hit(Enemy e,float dmg)
        {
            if(e.Dead)return;
            e.HP-=dmg;
            if(e.HP<=0){e.Dead=true;e.Body.gameObject.SetActive(false);Progress.Kill();Progress.RewardCoins(e.Boss?25:4);runCoins+=e.Boss?25:4;Notify(e.Boss?"Guardian defeated!":"Mischief defeated!");}
            else if(!e.Boss){e.Stun=.18f;e.State=0;e.Clock=.2f;}
            else if(e.State==1&&dmg>=5.2f){e.State=0;e.Stun=.38f;e.Tell.gameObject.SetActive(false);}
        }
        void Damage(int amount,bool falling)
        {
            if(!falling&&(hitCooldown>0||shield>0||dodge>0))return;
            if(block&&!falling)amount=Mathf.Max(0,amount-1);
            if(amount==0)return;hp-=amount;hitCooldown=.8f;Notify(falling?"Watch the gaps!":"Ouch! Dodge the warning rings.");
            if(hp<=0)End(false);
        }
        void PickupTick(float dt)
        {
            foreach(var p in stage.Pickups)
            {
                if(!p.Body.gameObject.activeSelf)continue;
                var pos=p.Body.localPosition;pos.y=p.BaseY+Mathf.Sin(Time.time*4+pos.x)*.13f;p.Body.localPosition=pos;
                p.Body.Rotate(Vector3.up,dt*95,Space.World);
                if(Vector3.Distance(player.position+Vector3.up*.7f,p.Body.position)>1.0f)continue;
                p.Body.gameObject.SetActive(false);
                switch(p.Kind)
                {
                    case 0: Progress.RewardCoins(1);runCoins++;break;
                    case 1:hp=Mathf.Min(maxHP,hp+2);Notify("Heart boost");break;
                    case 2:shield=9;Notify("Shield");break;
                    case 3:haste=8;Notify("Speed burst");break;
                    case 4:gems++;Notify("Emerald "+gems+"/3");break;
                }
            }
        }
        void PetTick(float dt)
        {
            if(pet==null)return;
            Vector3 target=player.position-player.forward*.65f+player.right*.9f;
            pet.position=Vector3.Lerp(pet.position,target,dt*6);pet.rotation=Quaternion.Slerp(pet.rotation,player.rotation,dt*6);
            petClock+=dt;if(petClock<3.5f)return;petClock=0;
            if(Progress.Data.pet==1){if(hp<maxHP)hp++;return;}
            if(Progress.Data.pet==3){foreach(var p in stage.Pickups)if(p.Kind==0&&p.Body.gameObject.activeSelf&&Vector3.Distance(player.position,p.Body.position)<3){p.Body.gameObject.SetActive(false);Progress.RewardCoins(1);runCoins++;}return;}
            foreach(var e in enemies)if(!e.Dead&&Vector3.Distance(e.Body.position,player.position)<3.5f){Hit(e,1.6f);break;}
        }
        void CameraTick(float dt)
        {
            if(player==null)return;
            Vector3 focus=player.position+Vector3.up*1.45f+player.forward*.45f;
            Vector3 desired=focus-Quaternion.Euler(pitch,yaw,0)*Vector3.forward*zoom;
            if(Physics.SphereCast(focus,.22f,(desired-focus).normalized,out var h,(desired-focus).magnitude,(1<<8)|(1<<9)))desired=focus+(desired-focus).normalized*Mathf.Max(1.7f,h.distance-.30f);
            cam.transform.position=cameraReady?Vector3.Lerp(cam.transform.position,desired,1-Mathf.Exp(-dt*12)):desired;
            cam.transform.rotation=Quaternion.LookRotation(focus-cam.transform.position);cameraReady=true;
        }
        void Notify(string value){message=value;messageEnd=Time.unscaledTime+2.5f;}
        void End(bool success)
        {
            if(screen!=ScreenState.Playing)return;
            win=success;lastStars=success?(hp>=maxHP-1?3:hp>=2?2:1):0;
            if(success&&mode==GameMode.Story)Progress.Finish(level,lastStars,elapsed);
            Progress.Save();Change(ScreenState.Result);
        }
        void OnApplicationPause(bool paused){if(paused&&Progress.Data!=null){Progress.Save();if(screen==ScreenState.Playing)Change(ScreenState.Pause);}}
        void OnApplicationQuit(){if(Progress.Data!=null)Progress.Save();}
        void HazardTick(float dt)
        {
            foreach(var h in stage.Hazards)
            {
                float phase=Time.time*(1.6f+.13f*stage.World)+h.Phase;
                Vector3 offset=h.Type==0?Vector3.right*Mathf.Sin(phase)*h.Range:h.Type==1?Vector3.forward*Mathf.Sin(phase)*h.Range:new Vector3(Mathf.Cos(phase),0,Mathf.Sin(phase))*h.Range;
                h.Body.position=h.Origin+offset;
                if(Vector3.Distance(player.position+Vector3.up*.5f,h.Body.position)<.85f)Damage(1,false);
            }
        }
        static Texture2D Solid(Color c){var t=new Texture2D(1,1);t.SetPixel(0,0,c);t.Apply();return t;}
        void Styles()
        {
            if(title!=null)return;
            guiPanel=Solid(new Color(.07f,.10f,.09f,.84f));guiButton=Solid(new Color(.22f,.34f,.24f,1));
            title=new GUIStyle(GUI.skin.label){fontSize=35,fontStyle=FontStyle.Bold,alignment=TextAnchor.MiddleLeft,wordWrap=true};title.normal.textColor=new Color(1,.91f,.65f);
            text=new GUIStyle(GUI.skin.label){fontSize=20,wordWrap=true};text.normal.textColor=Color.white;
            small=new GUIStyle(text){fontSize=15};
            stat=new GUIStyle(text){fontSize=18,fontStyle=FontStyle.Bold,alignment=TextAnchor.MiddleCenter};
            panel=new GUIStyle(GUI.skin.box);panel.normal.background=guiPanel;
            button=new GUIStyle(GUI.skin.button){fontSize=18,fontStyle=FontStyle.Bold,wordWrap=true};button.normal.background=guiButton;button.normal.textColor=Color.white;button.hover.textColor=new Color(1,.87f,.48f);
        }
        void Box(Rect r)=>GUI.Box(r,GUIContent.none,panel);
        void Label(Rect r,string s,GUIStyle style=null)=>GUI.Label(r,s,style??text);
        bool Btn(Rect r,string s)=>GUI.Button(r,s,button);
        void OnGUI()
        {
            Styles();
            var old=GUI.matrix;GUI.matrix=Matrix4x4.TRS(Vector3.zero,Quaternion.identity,new Vector3(Screen.width/W,Screen.height/H,1));
            switch(screen)
            {
                case ScreenState.Home:HomeGUI();break;
                case ScreenState.Levels:LevelsGUI();break;
                case ScreenState.Wardrobe:WardrobeGUI();break;
                case ScreenState.Settings:SettingsGUI();break;
                case ScreenState.Missions:MissionsGUI();break;
                case ScreenState.Story:StoryGUI();break;
                case ScreenState.Playing:HUD();break;
                case ScreenState.Pause:
                    HUD();Box(new Rect(340,135,320,310));Label(new Rect(365,155,285,55),"Paused",title);
                    if(Btn(new Rect(370,220,260,48),"Resume"))Change(ScreenState.Playing);
                    if(Btn(new Rect(370,280,260,48),"Restart"))StartLevel(level,mode,false);
                    if(Btn(new Rect(370,340,260,48),"Main menu")){Progress.Save();Change(ScreenState.Home);}break;
                case ScreenState.Result:
                    Box(new Rect(265,95,470,370));Label(new Rect(290,115,420,72),win?"Adventure complete!":"Try again",title);
                    Label(new Rect(292,190,420,110),$"{Progress.Worlds[stage.World]}  •  {mode}\nCoins: +{runCoins}   Time: {elapsed:0.0}s\n{(win?new string('★',lastStars):"Keep exploring!")}");
                    if(win&&mode==GameMode.Story&&level<100&&Btn(new Rect(300,300,400,47),"Next level"))StartLevel(level+1,mode);
                    if(Btn(new Rect(300,355,195,48),"Retry"))StartLevel(level,mode,false);
                    if(Btn(new Rect(505,355,195,48),"Home"))Change(ScreenState.Home);break;
            }
            GUI.matrix=old;
        }
        void HomeGUI()
        {
            Box(new Rect(38,40,385,478));
            Label(new Rect(62,54,340,80),"CLAYTOPIA\nThe Lost Crystal",title);
            Label(new Rect(65,135,330,55),$"{Progress.Data.crystals}/10 crystals  •  {Progress.Data.coins} coins\nExplorer rank {1+Progress.Data.xp/100}");
            if(Btn(new Rect(64,200,335,55),"Continue story  •  Level "+Progress.Data.unlocked))StartLevel(Progress.Data.unlocked,GameMode.Story);
            if(Btn(new Rect(64,265,163,43),"World map"))Change(ScreenState.Levels);
            if(Btn(new Rect(237,265,162,43),"Wardrobe"))Change(ScreenState.Wardrobe);
            if(Btn(new Rect(64,318,163,43),"Missions"))Change(ScreenState.Missions);
            if(Btn(new Rect(237,318,162,43),"Settings"))Change(ScreenState.Settings);
            Label(new Rect(65,375,330,35),"Challenge modes",stat);
            GameMode[] modes={GameMode.Survival,GameMode.BossRush,GameMode.TimeTrial,GameMode.TreasureHunt,GameMode.Endless};
            for(int i=0;i<modes.Length;i++)
            {
                int j=i;
                if(Btn(new Rect(64+(i%2)*172,411+(i/2)*32,164,30),modes[i].ToString()))StartLevel(modes[j]==GameMode.BossRush?10:Progress.Data.unlocked,modes[j],false);
            }
        }
        void Header(string name)
        {
            Box(new Rect(40,38,920,484));Label(new Rect(65,48,670,65),name,title);
            if(Btn(new Rect(820,55,110,42),"Back"))Change(ScreenState.Home);
        }
        void LevelsGUI()
        {
            Header("The ten kingdoms");
            levelScroll=GUI.BeginScrollView(new Rect(65,120,870,375),levelScroll,new Rect(0,0,831,10*104));
            for(int w=0;w<10;w++)
            {
                GUI.color=Color.Lerp(Progress.Ground[w],Color.white,.55f);
                Label(new Rect(10,w*104,800,30),$"{w+1}. {Progress.Worlds[w]}",stat);
                GUI.color=Color.white;
                for(int n=0;n<10;n++)
                {
                    int l=w*10+n+1;GUI.enabled=l<=Progress.Data.unlocked;
                    string s=l.ToString()+(n==9?" ♦":"")+"\n"+(Progress.Data.stars[l-1]>0?new string('★',Progress.Data.stars[l-1]):l<=Progress.Data.unlocked?"Play":"Locked");
                    if(Btn(new Rect(8+n*82,w*104+34,77,58),s))StartLevel(l,GameMode.Story);
                    GUI.enabled=true;
                }
            }
            GUI.EndScrollView();
        }
        void WardrobeGUI()
        {
            Header("Explorer wardrobe  •  "+Progress.Data.coins+" coins");
            string[] tabs={"Heroes","Outfits","Weapons","Pets"};
            for(int i=0;i<4;i++)if(Btn(new Rect(65+i*220,120,210,42),tabs[i])){wardrobeTab=i;wardrobeScroll=Vector2.zero;}
            var d=Progress.Data;
            string[] names=wardrobeTab==0?Progress.Heroes:wardrobeTab==1?Progress.Outfits:wardrobeTab==2?Progress.Weapons:Progress.Pets;
            int owned=wardrobeTab==0?d.ownedHeroes:wardrobeTab==1?d.ownedOutfits:wardrobeTab==2?d.ownedWeapons:d.ownedPets;
            int selected=wardrobeTab==0?d.hero:wardrobeTab==1?d.outfit:wardrobeTab==2?d.weapon:d.pet;
            string[][] descriptions={
                new[]{"Balanced adventurer","Stronger spell","Faster movement","Shield on skill","Speed burst on skill","Seven hearts"},
                new[]{"Classic leaf color","Royal pigment","Ruby pigment","Ocean pigment","Golden pigment"},
                new[]{"Basic damage","Stronger strikes","Magic staff","Heavy hammer","Highest base damage"},
                new[]{"Solo adventure","Periodic healing","Attacks enemies","Collects nearby coins","Attacks enemies"}
            };
            wardrobeScroll=GUI.BeginScrollView(new Rect(65,180,870,315),wardrobeScroll,new Rect(0,0,832,names.Length*68));
            for(int i=0;i<names.Length;i++)
            {
                int cost=i*(wardrobeTab==0?90:wardrobeTab==3?75:55);
                bool has=Progress.Owned(owned,i,names.Length);
                Label(new Rect(12,i*68,500,30),names[i],text);Label(new Rect(14,i*68+28,500,27),descriptions[wardrobeTab][i],small);
                GUI.enabled=selected!=i&&(has||d.coins>=cost);
                if(Btn(new Rect(590,i*68+5,220,48),selected==i?"Equipped":has?"Equip":"Unlock  "+cost+" coins"))
                {
                    if(wardrobeTab==0&&Progress.Buy(ref d.ownedHeroes,i,cost,names.Length))d.hero=i;
                    if(wardrobeTab==1&&Progress.Buy(ref d.ownedOutfits,i,cost,names.Length))d.outfit=i;
                    if(wardrobeTab==2&&Progress.Buy(ref d.ownedWeapons,i,cost,names.Length))d.weapon=i;
                    if(wardrobeTab==3&&Progress.Buy(ref d.ownedPets,i,cost,names.Length))d.pet=i;
                    Progress.Save();
                }
                GUI.enabled=true;
            }
            GUI.EndScrollView();
            Label(new Rect(68,500,850,25),"Offline coin unlocks only. Real-money store not connected.",small);
        }
        void SettingsGUI()
        {
            Header("Graphics & controls");
            Label(new Rect(75,125,840,45),"Graphics preset");
            string[] names={"Low / 30 FPS","Medium / 60 FPS","High / 60 FPS"};
            for(int i=0;i<3;i++)
            {
                GUI.enabled=Progress.Data.quality!=i;
                if(Btn(new Rect(75+i*280,180,265,48),names[i])){Progress.Data.quality=i;ApplyQuality();Progress.Save();}
                GUI.enabled=true;
            }
            Label(new Rect(75,245,820,185),"Desktop: WASD / arrows move • Space double jump • Right mouse drag camera • Scroll zoom\nF light combo • G heavy attack • Q dodge • E skill • Ctrl block • Shift sprint • Esc pause\nMobile: left thumb movement, right-side drag camera, skill / dodge / attack / jump touch buttons.");
        }
        void MissionsGUI()
        {
            Header("Explorer journal");
            Progress.RefreshDaily();var d=Progress.Data;
            Label(new Rect(75,130,830,55),$"Daily login streak: {d.dailyStreak}    Rank: {1+d.xp/100}    Crystals: {d.crystals}/10");
            GUI.enabled=d.lastDaily!=Progress.Today;
            if(Btn(new Rect(75,190,320,46),GUI.enabled?"Claim daily login reward":"Daily reward claimed"))Progress.Daily();
            GUI.enabled=true;
            Label(new Rect(75,252,820,75),$"Daily mission: Defeat 5 creatures / collect 15 coins\n{Mathf.Min(d.dailyKills,5)}/5 creatures  •  {Mathf.Min(d.dailyCoins,15)}/15 coins");
            GUI.enabled=!d.dailyClaimed&&d.dailyKills>=5&&d.dailyCoins>=15;
            if(Btn(new Rect(75,335,320,46),d.dailyClaimed?"Mission reward claimed":"Claim 50 coins")){d.dailyClaimed=true;d.coins+=50;Progress.Save();}
            GUI.enabled=true;
            Label(new Rect(75,400,830,90),$"Completed: {d.completed}/100    Enemies defeated: {d.kills}\nBest survival wave: {d.bestSurvival}    Boss rush: {d.bestBossRush}/10    Endless stages: {d.bestEndless}");
        }
        void StoryGUI()
        {
            Box(new Rect(270,105,460,350));
            Label(new Rect(295,125,410,95),Progress.Worlds[stage.World],title);
            Label(new Rect(295,230,410,112),Progress.Chapters[stage.World]+(stage.Boss?"\nGuardian: "+Progress.Bosses[stage.World]:""));
            if(Btn(new Rect(300,365,400,55),"Begin adventure"))Change(ScreenState.Playing);
        }
        void HUD()
        {
            Box(new Rect(15,12,300,70));
            Label(new Rect(22,17,286,30),$"♥ {hp}/{maxHP}   •   Coins {Progress.Data.coins}   •   Lv {level}",stat);
            Label(new Rect(24,47,295,28),$"{Progress.Worlds[stage.World]}  |  {mode}   {elapsed:0}s",small);
            if(Btn(new Rect(877,17,105,44),"Pause")&&screen==ScreenState.Playing)Change(ScreenState.Pause);
            if(stage.ArenaOnly)Label(new Rect(695,15,155,35),"Wave "+wave,stat);
            if(stage.RequiredGems>0)Label(new Rect(450,15,400,35),"Emeralds "+gems+"/3",stat);
            if(shield>0||haste>0)Label(new Rect(450,50,400,30),(shield>0?"SHIELD  ":"")+(haste>0?"SPEED UP":""),stat);
            var boss=enemies.Find(e=>e.Boss&&!e.Dead&&Vector3.Distance(player.position,e.Body.position)<18);
            if(boss!=null)
            {
                Box(new Rect(330,14,350,58));Label(new Rect(337,18,336,27),Progress.Bosses[stage.World]+"  •  Phase "+(boss.Phase+1),stat);
                GUI.color=new Color(.9f,.30f,.27f);GUI.DrawTexture(new Rect(342,53,325*Mathf.Clamp01(boss.HP/boss.Max),8),Texture2D.whiteTexture);GUI.color=Color.white;
            }
            if(Time.unscaledTime<messageEnd){Box(new Rect(315,486,370,36));Label(new Rect(319,487,362,34),message,stat);}
            if(Application.isMobilePlatform)
            {
                Box(new Rect(42,350,166,166));Label(new Rect(48,395,155,65),"MOVE",stat);
                Box(new Rect(670,352,140,58));Label(new Rect(670,357,140,45),"HEAVY",stat);
                Box(new Rect(832,352,145,58));Label(new Rect(832,357,145,45),"BLOCK",stat);
                string[] actions={"SKILL","DODGE","ATTACK","JUMP"};
                for(int i=0;i<4;i++){Box(new Rect(654+i*82,420,78,96));Label(new Rect(655+i*82,430,76,70),actions[i],stat);}
            }
            else Label(new Rect(18,526,965,25),"WASD move   •   SPACE jump x2   •   F attack   G heavy   Q dodge   E skill   CTRL block   RMB camera",small);
        }
    }
}
