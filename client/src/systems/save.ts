import * as api from "../api/client";

let saveTimer = null;
let lastSavePromise = null;

export function scheduleServerSave(state, { immediate = false } = {}) {
  if (!state.player || !state.characterId) return;

  clearTimeout(saveTimer);

  const run = () => {
    lastSavePromise = api
      .saveCharacter(state.characterId, {
        player: state.player,
        zoneKills: state.instanceKills || 0,
      })
      .then((res) => {
        state.lastSavedAt = res.savedAt;
        return res;
      })
      .catch((err) => {
        console.warn("[save] falhou:", err.message);
        throw err;
      });
    return lastSavePromise;
  };

  if (immediate) return run();
  saveTimer = setTimeout(run, 15000);
  return lastSavePromise;
}

export async function flushSave(state) {
  clearTimeout(saveTimer);
  if (!state.player || !state.characterId) return null;
  // sessões de analyzer embutidas no player (F5)
  if (state.huntSession && state.player.location === "instance") {
    state.player.savedHuntSession = state.huntSession;
  }
  if (state.trainSession && state.player.activity === "training") {
    const s = state.trainSession;
    state.player.savedTrainSession = {
      startedAt: s.startedAt,
      skillKey: s.skillKey,
      mode: s.mode,
      skillStart: s.skillStart,
      skillBest: s.skillBest,
    };
    state.player.trainSessionStartedAt = s.startedAt;
    state.player.trainSessionSkillStart = s.skillStart;
    state.player.trainSessionSkillBest = s.skillBest;
    state.player.trainSessionMode = s.mode;
    state.player.trainSessionSkillKey = s.skillKey;
  }
  state.player.savedInstanceKills = state.instanceKills || 0;
  return api.saveCharacter(state.characterId, {
    player: state.player,
    zoneKills: state.instanceKills || 0,
  });
}

export function clearLocalLegacy() {
  // saves locais antigos (BarHero) + qualquer chave Ashoria legada
  localStorage.removeItem("barhero_save_v1");
  localStorage.removeItem("barhero_save_v2");
  localStorage.removeItem("ashoria_save_v1");
  localStorage.removeItem("ashoria_save_v2");
}
