using System;
using UnityEngine;

namespace Claytopia
{
    public enum GameMode { Story, Survival, BossRush, TimeTrial, TreasureHunt, Endless }
    [Serializable] public class SaveData
    {
        public int version = 1, unlocked = 1, coins, crystals, hero, outfit, weapon, pet, xp, quality = 1;
        public int ownedHeroes = 1, ownedOutfits = 1, ownedWeapons = 1, ownedPets = 1;
        public int completed, kills, collected, bestSurvival, bestBossRush, bestEndless, dailyStreak;
        public string lastDaily = "", missionDate = "";
        public int dailyKills, dailyCoins;
        public bool dailyClaimed;
        public int[] stars = new int[100];
        public float[] bestTimes = new float[100];
    }
    public static class Progress
    {
        const string Key = "Claytopia.Native.Save.v1";
        public static SaveData Data { get; private set; }
        public static void Load()
        {
            try { Data = JsonUtility.FromJson<SaveData>(PlayerPrefs.GetString(Key, "{}")); }
            catch { Data = null; }
            Data ??= new SaveData();
            if (Data.stars == null || Data.stars.Length != 100) Data.stars = new int[100];
            if (Data.bestTimes == null || Data.bestTimes.Length != 100) Data.bestTimes = new float[100];
            Data.unlocked = Mathf.Clamp(Data.unlocked, 1, 100);
            Data.coins = Mathf.Max(0, Data.coins);
            Data.ownedHeroes |= 1; Data.ownedOutfits |= 1; Data.ownedWeapons |= 1; Data.ownedPets |= 1;
            Data.hero = Owned(Data.ownedHeroes, Data.hero, Heroes.Length) ? Data.hero : 0;
            Data.outfit = Owned(Data.ownedOutfits, Data.outfit, Outfits.Length) ? Data.outfit : 0;
            Data.weapon = Owned(Data.ownedWeapons, Data.weapon, Weapons.Length) ? Data.weapon : 0;
            Data.pet = Owned(Data.ownedPets, Data.pet, Pets.Length) ? Data.pet : 0;
            Data.quality = Mathf.Clamp(Data.quality, 0, 2);
            RefreshDaily();
        }
        public static void Save() { PlayerPrefs.SetString(Key, JsonUtility.ToJson(Data)); PlayerPrefs.Save(); }
        public static string Today => DateTime.UtcNow.ToString("yyyy-MM-dd");
        public static void RefreshDaily()
        {
            if (Data.missionDate == Today) return;
            Data.missionDate = Today; Data.dailyKills = 0; Data.dailyCoins = 0; Data.dailyClaimed = false;
        }
        public static bool Owned(int bits, int index, int count) => index >= 0 && index < count && (bits & (1 << index)) != 0;
        public static void RewardCoins(int n) { RefreshDaily(); Data.coins += n; Data.collected += n; Data.dailyCoins += n; }
        public static void Kill() { RefreshDaily(); Data.kills++; Data.dailyKills++; Data.xp += 12; }
        public static bool Buy(ref int bits, int index, int cost, int count)
        {
            if (index < 0 || index >= count) return false;
            if (!Owned(bits,index,count)) { if (Data.coins < cost) return false; Data.coins -= cost; bits |= 1 << index; }
            return true;
        }
        public static void Daily()
        {
            if (Data.lastDaily == Today) return;
            Data.dailyStreak = Data.lastDaily == DateTime.UtcNow.AddDays(-1).ToString("yyyy-MM-dd") ? Data.dailyStreak + 1 : 1;
            Data.lastDaily = Today; Data.coins += 25 + Mathf.Min(Data.dailyStreak, 7)*5; Save();
        }
        public static void Finish(int level, int stars, float seconds)
        {
            int i = Mathf.Clamp(level-1,0,99);
            bool first = Data.stars[i] == 0;
            Data.stars[i] = Mathf.Max(Data.stars[i],stars);
            if (Data.bestTimes[i] <= 0 || seconds < Data.bestTimes[i]) Data.bestTimes[i] = seconds;
            Data.unlocked = Mathf.Max(Data.unlocked, Mathf.Min(100, level+1));
            if (first) { Data.completed++; Data.coins += 30; if (level % 10 == 0) Data.crystals++; }
            Data.xp += first ? 50 : 10; Save();
        }
        public static readonly string[] Heroes = {"Scout","Wizard","Ninja","Robot","Dragon","Titan"};
        public static readonly string[] Outfits = {"Leaf green","Royal purple","Ruby red","Ocean blue","Sun gold"};
        public static readonly string[] Weapons = {"Clay sword","Crystal saber","Sun staff","Frost hammer","Star blade"};
        public static readonly string[] Pets = {"None","Sprout fox","Pocket dragon","Moon owl","Tin bot"};
        public static readonly string[] Worlds = {"Enchanted Forest","Volcano Kingdom","Frozen Peaks","Lost Desert","Coral City","Haunted Valley","Candy Kingdom","Dinosaur Island","Sky Kingdom","Starfall Planet"};
        public static readonly string[] Bosses = {"Bramble Giant","Magma Drake","Frost Titan","Sand Sphinx","Coral Kraken","Moon Wraith","Sugar Colossus","Amber Rex","Storm Griffin","Shadow Emperor"};
        public static readonly string[] Chapters = {
            "Find the first crystal beneath the roots of the ancient forest.",
            "Cross molten clay rivers to awaken the sleeping mountain.",
            "Follow frozen footprints to the crystal inside the glacier.",
            "Explore the ruins and outsmart the desert guardians.",
            "Recover the pearl crystal from a sunken miniature city.",
            "Light the lanterns and dispel the shadow over the valley.",
            "Break the sugar spell before the kingdom melts.",
            "Return the amber crystal to the prehistoric sanctuary.",
            "Cross the drifting cloud islands to reach the storm citadel.",
            "Defeat the Shadow Emperor and reunite the ten crystals."
        };
        public static readonly Color[] Ground = {
            new Color(.27f,.65f,.33f),new Color(.44f,.21f,.18f),new Color(.67f,.86f,.96f),new Color(.91f,.65f,.32f),
            new Color(.22f,.68f,.66f),new Color(.35f,.27f,.48f),new Color(.91f,.47f,.64f),new Color(.45f,.59f,.22f),
            new Color(.57f,.74f,.88f),new Color(.36f,.35f,.70f)
        };
        public static readonly Color[] Sky = {
            new Color(.65f,.83f,.86f),new Color(.87f,.56f,.39f),new Color(.72f,.86f,.99f),new Color(.97f,.81f,.57f),
            new Color(.28f,.64f,.76f),new Color(.36f,.32f,.52f),new Color(.99f,.72f,.82f),new Color(.73f,.80f,.57f),
            new Color(.60f,.79f,.99f),new Color(.22f,.24f,.43f)
        };
        public static readonly Color[] Clothes = {new Color(.19f,.67f,.40f),new Color(.57f,.32f,.82f),new Color(.86f,.23f,.28f),new Color(.17f,.53f,.91f),new Color(.99f,.68f,.16f)};
    }
}
