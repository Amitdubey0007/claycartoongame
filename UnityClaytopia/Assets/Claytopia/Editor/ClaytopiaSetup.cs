using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Claytopia.Editor
{
    public static class ClaytopiaSetup
    {
        const string Generated = "Assets/Claytopia/Generated";
        const string ScenePath = Generated+"/Adventure.unity";
        const string PipelinePath = Generated+"/ClaytopiaURP.asset";
        const string RendererPath = Generated+"/ClaytopiaRenderer.asset";
        const string TemplatePath = "Assets/Claytopia/Resources/ClayMaterial.mat";

        [InitializeOnLoadMethod]
        static void FirstImport()
        {
            EditorApplication.delayCall += () =>
            {
                if (EditorApplication.isPlayingOrWillChangePlaymode || AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath)!=null) return;
                try { Setup(); }
                catch (Exception ex) { Debug.LogError("Claytopia setup failed. Use Claytopia > Setup project and see console. "+ex); }
            };
        }
        [MenuItem("Claytopia/Setup project")]
        public static void Setup()
        {
            Directory.CreateDirectory(Generated);
            Directory.CreateDirectory("Assets/Claytopia/Resources");
            AssetDatabase.Refresh();
            var renderer = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(RendererPath);
            if (renderer==null)
            {
                renderer=ScriptableObject.CreateInstance<UniversalRendererData>();
                AssetDatabase.CreateAsset(renderer,RendererPath);
            }
            var pipeline=AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(PipelinePath);
            if(pipeline==null)
            {
                pipeline=UniversalRenderPipelineAsset.Create(renderer);
                pipeline.supportsHDR=false;pipeline.msaaSampleCount=2;pipeline.shadowDistance=45;pipeline.renderScale=1;
                pipeline.supportsCameraDepthTexture=false;pipeline.supportsCameraOpaqueTexture=false;
                AssetDatabase.CreateAsset(pipeline,PipelinePath);
            }
            GraphicsSettings.defaultRenderPipeline=pipeline;
            QualitySettings.renderPipeline=pipeline;
            Shader shader=Shader.Find("Universal Render Pipeline/Lit");
            if(shader==null)throw new InvalidOperationException("URP Lit shader not imported yet.");
            if(AssetDatabase.LoadAssetAtPath<Material>(TemplatePath)==null)
            {
                var template=new Material(shader);template.EnableKeyword("_NORMALMAP");
                AssetDatabase.CreateAsset(template,TemplatePath);
            }
            if(AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath)==null)
            {
                if(!Application.isBatchMode&&!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())return;
                var sc=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
                new GameObject("Adventure runtime").AddComponent<AdventureGame>();
                if(!EditorSceneManager.SaveScene(sc,ScenePath))throw new InvalidOperationException("Failed to save scene");
            }
            EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};
            PlayerSettings.companyName="Claytopia Studio";
            PlayerSettings.productName="Claytopia Adventure - Unity Test";
            PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android,"com.claytopia.adventure.unitytest");
            PlayerSettings.bundleVersion="0.1.0";
            PlayerSettings.Android.bundleVersionCode=1;
            PlayerSettings.Android.minSdkVersion=AndroidSdkVersions.AndroidApiLevel26;
            PlayerSettings.Android.targetSdkVersion=AndroidSdkVersions.AndroidApiLevelAuto;
            PlayerSettings.Android.targetArchitectures=AndroidArchitecture.ARM64;
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android,ScriptingImplementation.IL2CPP);
            PlayerSettings.defaultInterfaceOrientation=UIOrientation.LandscapeLeft;
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android,false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.Android,new[]{GraphicsDeviceType.OpenGLES3});
            // The project uses Unity's built-in Input API; select Input Manager (Old).
            var settings=AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset");
            if(settings.Length>0)
            {
                var serialized=new SerializedObject(settings[0]);var prop=serialized.FindProperty("activeInputHandler");
                if(prop!=null){prop.intValue=0;serialized.ApplyModifiedPropertiesWithoutUndo();}
            }
            AssetDatabase.SaveAssets();
            Debug.Log("Claytopia ready. Open "+ScenePath+" and press Play.");
        }
        [MenuItem("Claytopia/Open adventure")]
        public static void OpenAdventure()
        {
            if(AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath)==null)Setup();
            if(EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())EditorSceneManager.OpenScene(ScenePath);
        }
        [MenuItem("Claytopia/Build Android test APK")]
        public static void BuildTestApk()
        {
            if(AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath)==null)Setup();
            if(!BuildPipeline.IsBuildTargetSupported(BuildTargetGroup.Android,BuildTarget.Android))
                throw new InvalidOperationException("Install Android Build Support, SDK/NDK and OpenJDK in Unity Hub.");
            Directory.CreateDirectory("Builds/Android");
            EditorUserBuildSettings.buildAppBundle=false;
            PlayerSettings.Android.useCustomKeystore=false;
            var result=BuildPipeline.BuildPlayer(new BuildPlayerOptions {
                scenes=new[]{ScenePath},locationPathName="Builds/Android/Claytopia-Unity-Test.apk",
                target=BuildTarget.Android, options=BuildOptions.Development
            });
            if(result.summary.result!=UnityEditor.Build.Reporting.BuildResult.Succeeded)
                throw new InvalidOperationException("APK build did not succeed: "+result.summary.result);
            Debug.Log("Built "+result.summary.outputPath);
        }

        // Execute in a licensed Unity editor: -batchmode -quit -executeMethod Claytopia.Editor.ClaytopiaSetup.ValidateProject
        public static void ValidateProject()
        {
            Setup();
            if(AssetDatabase.LoadAssetAtPath<SceneAsset>(ScenePath)==null)throw new InvalidOperationException("No scene");
            if(GraphicsSettings.defaultRenderPipeline==null)throw new InvalidOperationException("No URP");
            if(AssetDatabase.LoadAssetAtPath<Material>(TemplatePath)==null)throw new InvalidOperationException("No clay material");
            if(Progress.Worlds.Length!=10||Progress.Bosses.Length!=10||Progress.Chapters.Length!=10||Progress.Ground.Length!=10||Progress.Sky.Length!=10)
                throw new InvalidOperationException("Invalid chapter content");
            Debug.Log("Claytopia editor setup validation passed. Gameplay/device tests are separate.");
        }
    }
}
