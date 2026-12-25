'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const zlib = require('node:zlib');
const http = require('node:http');
const path = require('node:path');
const { McpRegistry } = require('./dsai-mcp');
const learning = require('./dsai-learning');
const retrieval = require('./dsai-retrieval');
const persona = require('./dsai-persona');
const permissions = require('./dsai-permissions');
const browserVerify = require('./dsai-browser-verify');
const browserSettings = require('./dsai-browser-settings');
const adultSites = require('./dsai-adult-sites');
const gates = require('./dsai-gates');
const modelSwitch = require('./dsai-model-switch');
const automation = require('./dsai-automation');
const conversation = require('./dsai-conversation');
const backup = require('./dsai-backup');
const selfUpdate = require('./dsai-update');
const multipart = require('./dsai-multipart');
const instant = require('./dsai-instant');
const intent = require('./dsai-intent');
const agentThinking = require('./dsai-agent');
const reminders = require('./dsai-reminders');
const todo = require('./dsai-todo');
const storageCare = require('./dsai-storage');
const briefing = require('./dsai-briefing');
const fuzzy = require('./dsai-fuzzy');
const passwordTools = require('./dsai-password');
const textTools = require('./dsai-text');
const habits = require('./dsai-habits');
const answerStyle = require('./dsai-style');
const commandsHelp = require('./dsai-commands');
const systemInfoTools = require('./dsai-system');
const quizTools = require('./dsai-quiz');
const standing = require('./dsai-standing');
const countdowns = require('./dsai-countdown');
const expenses = require('./dsai-expenses');
const water = require('./dsai-water');
const sleep = require('./dsai-sleep');
const mood = require('./dsai-mood');
const workout = require('./dsai-workout');
const journal = require('./dsai-journal');
const weight = require('./dsai-weight');
const savings = require('./dsai-savings');
const steps = require('./dsai-steps');
const reading = require('./dsai-reading');
const plants = require('./dsai-plants');
const subs = require('./dsai-subs');
const fuel = require('./dsai-fuel');
const warranty = require('./dsai-warranty');
const pets = require('./dsai-pets');
const maintenance = require('./dsai-maintenance');
const meds = require('./dsai-meds');
const debts = require('./dsai-debts');
const lent = require('./dsai-lent');
const vehicle = require('./dsai-vehicle');
const inventory = require('./dsai-inventory');
const bills = require('./dsai-bills');
const appointments = require('./dsai-appointments');
const focusLog = require('./dsai-focuslog');
const screen = require('./dsai-screen');
const coffee = require('./dsai-coffee');
const drinks = require('./dsai-drinks');
const serves = require('./dsai-serves');
const energy = require('./dsai-energy');
const stress = require('./dsai-stress');
const pain = require('./dsai-pain');
const productivity = require('./dsai-productivity');
const confidence = require('./dsai-confidence');
const motivation = require('./dsai-motivation');
const calm = require('./dsai-calm');
const happiness = require('./dsai-happiness');
const gratitudeScore = require('./dsai-gratitude-score');
const social = require('./dsai-social');
const focusScore = require('./dsai-focus-score');
const sleepQuality = require('./dsai-sleep-quality');
const appetite = require('./dsai-appetite');
const creativity = require('./dsai-creativity');
const patience = require('./dsai-patience');
const kindness = require('./dsai-kindness');
const courage = require('./dsai-courage');
const honesty = require('./dsai-honesty');
const discipline = require('./dsai-discipline');
const resilience = require('./dsai-resilience');
const optimism = require('./dsai-optimism');
const balance = require('./dsai-balance');
const clarity = require('./dsai-clarity');
const purpose = require('./dsai-purpose');
const connection = require('./dsai-connection');
const presence = require('./dsai-presence');
const acceptance = require('./dsai-acceptance');
const forgiveness = require('./dsai-forgiveness');
const compassion = require('./dsai-compassion');
const joy = require('./dsai-joy');
const peace = require('./dsai-peace');
const love = require('./dsai-love');
const hope = require('./dsai-hope');
const faith = require('./dsai-faith');
const trust = require('./dsai-trust');
const humility = require('./dsai-humility');
const generosity = require('./dsai-generosity');
const wisdom = require('./dsai-wisdom');
const curiosity = require('./dsai-curiosity');
const wonder = require('./dsai-wonder');
const awe = require('./dsai-awe');
const flow = require('./dsai-flow');
const mindfulness = require('./dsai-mindfulness');
const equanimity = require('./dsai-equanimity');
const serenity = require('./dsai-serenity');
const tranquility = require('./dsai-tranquility');
const stillness = require('./dsai-stillness');
const silence = require('./dsai-silence');
const solitude = require('./dsai-solitude');
const nature = require('./dsai-nature');
const sunlight = require('./dsai-sunlight');
const freshAir = require('./dsai-fresh-air');
const movement = require('./dsai-movement');
const posture = require('./dsai-posture');
const flexibility = require('./dsai-flexibility');
const strength = require('./dsai-strength');
const endurance = require('./dsai-endurance');
const stamina = require('./dsai-stamina');
const agility = require('./dsai-agility');
const coordination = require('./dsai-coordination');
const speed = require('./dsai-speed');
const power = require('./dsai-power');
const recovery = require('./dsai-recovery');
const readiness = require('./dsai-readiness');
const vitality = require('./dsai-vitality');
const vigour = require('./dsai-vigour');
const zest = require('./dsai-zest');
const enthusiasm = require('./dsai-enthusiasm');
const passion = require('./dsai-passion');
const drive = require('./dsai-drive');
const ambition = require('./dsai-ambition');
const vision = require('./dsai-vision');
const inspiration = require('./dsai-inspiration');
const determination = require('./dsai-determination');
const perseverance = require('./dsai-perseverance');
const grit = require('./dsai-grit');
const wellbeing = require('./dsai-wellbeing');
const wellness = require('./dsai-wellness');
const health = require('./dsai-health');
const fitness = require('./dsai-fitness');
const nutrition = require('./dsai-nutrition');
const hydration = require('./dsai-hydration');
const rest = require('./dsai-rest');
const relaxation = require('./dsai-relaxation');
const teamwork = require('./dsai-teamwork');
const leadership = require('./dsai-leadership');
const communication = require('./dsai-communication');
const learning_score = require('./dsai-learning-score');
const study = require('./dsai-study');
const coding = require('./dsai-coding');
const writing = require('./dsai-writing');
const music = require('./dsai-music');
const art = require('./dsai-art');
const family = require('./dsai-family');
const friendship = require('./dsai-friendship');
const work_score = require('./dsai-work-score');
const home_score = require('./dsai-home-score');
const money_score = require('./dsai-money-score');
const time_score = require('./dsai-time-score');
const day_score = require('./dsai-day-score');
const week_score = require('./dsai-week-score');
const life_score = require('./dsai-life-score');
const overall_score = require('./dsai-overall-score');
const thankfulness = require('./dsai-thankfulness');
const contentment = require('./dsai-contentment');
const satisfaction = require('./dsai-satisfaction');
const fulfilment = require('./dsai-fulfilment');
const meaning = require('./dsai-meaning');
const belonging = require('./dsai-belonging');
const safety_score = require('./dsai-safety-score');
const comfort = require('./dsai-comfort');
const ease = require('./dsai-ease');
const lightness = require('./dsai-lightness');
const brightness = require('./dsai-brightness');
const warmth = require('./dsai-warmth');
const openness = require('./dsai-openness');
const authenticity = require('./dsai-authenticity');
const integrity = require('./dsai-integrity');
const responsibility = require('./dsai-responsibility');
const reliability = require('./dsai-reliability');
const consistency = require('./dsai-consistency');
const punctuality = require('./dsai-punctuality');
const organisation = require('./dsai-organisation');
const tidiness = require('./dsai-tidiness');
const cleanliness = require('./dsai-cleanliness');
const frugality = require('./dsai-frugality');
const simplicity = require('./dsai-simplicity');
const minimalism = require('./dsai-minimalism');
const sustainability = require('./dsai-sustainability');
const eco_score = require('./dsai-eco-score');
const charity = require('./dsai-charity');
const volunteering = require('./dsai-volunteering');
const community = require('./dsai-community');
const neighbourliness = require('./dsai-neighbourliness');
const hospitality = require('./dsai-hospitality');
const mentoring = require('./dsai-mentoring');
const teaching = require('./dsai-teaching');
const coaching = require('./dsai-coaching');
const listening = require('./dsai-listening');
const empathy = require('./dsai-empathy');
const understanding = require('./dsai-understanding');
const tolerance = require('./dsai-tolerance');
const respect = require('./dsai-respect');
const fairness = require('./dsai-fairness');
const justice = require('./dsai-justice');
const mercy = require('./dsai-mercy');
const grace = require('./dsai-grace');
const dignity = require('./dsai-dignity');
const honour = require('./dsai-honour');
const loyalty = require('./dsai-loyalty');
const devotion = require('./dsai-devotion');
const commitment = require('./dsai-commitment');
const dedication = require('./dsai-dedication');
const sacrifice = require('./dsai-sacrifice');
const service_score = require('./dsai-service-score');
const stewardship = require('./dsai-stewardship');
const craftsmanship = require('./dsai-craftsmanship');
const excellence = require('./dsai-excellence');
const mastery = require('./dsai-mastery');
const skill_score = require('./dsai-skill-score');
const talent = require('./dsai-talent');
const practice_score = require('./dsai-practice-score');
const improvement = require('./dsai-improvement');
const growth = require('./dsai-growth');
const progress_score = require('./dsai-progress-score');
const achievement = require('./dsai-achievement');
const success_score = require('./dsai-success-score');
const win_score = require('./dsai-win-score');
const victory = require('./dsai-victory');
const triumph = require('./dsai-triumph');
const glory = require('./dsai-glory');
const pride = require('./dsai-pride');
const recognition = require('./dsai-recognition');
const appreciation = require('./dsai-appreciation');
const admiration = require('./dsai-admiration');
const encouragement = require('./dsai-encouragement');
const support_score = require('./dsai-support-score');
const care_score = require('./dsai-care-score');
const nurture = require('./dsai-nurture');
const tenderness = require('./dsai-tenderness');
const gentleness = require('./dsai-gentleness');
const softness = require('./dsai-softness');
const affection = require('./dsai-affection');
const fondness = require('./dsai-fondness');
const closeness = require('./dsai-closeness');
const intimacy = require('./dsai-intimacy');
const romance = require('./dsai-romance');
const attraction = require('./dsai-attraction');
const chemistry = require('./dsai-chemistry');
const spark_score = require('./dsai-spark-score');
const desire = require('./dsai-desire');
const longing = require('./dsai-longing');
const yearning = require('./dsai-yearning');
const nostalgia = require('./dsai-nostalgia');
const homesickness = require('./dsai-homesickness');
const loneliness = require('./dsai-loneliness');
const boredom = require('./dsai-boredom');
const tiredness = require('./dsai-tiredness');
const fatigue = require('./dsai-fatigue');
const sleepiness = require('./dsai-sleepiness');
const alertness = require('./dsai-alertness');
const wakefulness = require('./dsai-wakefulness');
const sharpness = require('./dsai-sharpness');
const lucidity = require('./dsai-lucidity');
const memory_score = require('./dsai-memory-score');
const recallLog = require('./dsai-recall');
const attention_score = require('./dsai-attention-score');
const concentration = require('./dsai-concentration');
const comprehension = require('./dsai-comprehension');
const reasoning = require('./dsai-reasoning');
const logic = require('./dsai-logic');
const analysis = require('./dsai-analysis');
const judgement = require('./dsai-judgement');
const decision_score = require('./dsai-decision-score');
const planning = require('./dsai-planning');
const strategy = require('./dsai-strategy');
const foresight = require('./dsai-foresight');
const insight = require('./dsai-insight');
const intuition = require('./dsai-intuition');
const instinct = require('./dsai-instinct');
const perception = require('./dsai-perception');
const awareness_score = require('./dsai-awareness-score');
const observation = require('./dsai-observation');
const reflection = require('./dsai-reflection');
const contemplation = require('./dsai-contemplation');
const meditation_score = require('./dsai-meditation-score');
const prayer_score = require('./dsai-prayer-score');
const spirituality = require('./dsai-spirituality');
const reverence = require('./dsai-reverence');
const sacredness = require('./dsai-sacredness');
const blessedness = require('./dsai-blessedness');
const holiness = require('./dsai-holiness');
const purity = require('./dsai-purity');
const innocence = require('./dsai-innocence');
const virtue = require('./dsai-virtue');
const goodness = require('./dsai-goodness');
const righteousness = require('./dsai-righteousness');
const morality = require('./dsai-morality');
const ethics = require('./dsai-ethics');
const conscience = require('./dsai-conscience');
const character_score = require('./dsai-character-score');
const nobility = require('./dsai-nobility');
const gallantry = require('./dsai-gallantry');
const chivalry = require('./dsai-chivalry');
const valour = require('./dsai-valour');
const bravery = require('./dsai-bravery');
const heroism = require('./dsai-heroism');
const fearlessness = require('./dsai-fearlessness');
const boldness = require('./dsai-boldness');
const daring = require('./dsai-daring');
const adventurousness = require('./dsai-adventurousness');
const exploration = require('./dsai-exploration');
const discovery = require('./dsai-discovery');
const invention = require('./dsai-invention');
const innovation = require('./dsai-innovation');
const experimentation = require('./dsai-experimentation');
const research_score = require('./dsai-research-score');
const inquiry = require('./dsai-inquiry');
const questioning = require('./dsai-questioning');
const scepticism = require('./dsai-scepticism');
const critical_thinking = require('./dsai-critical-thinking');
const open_mindedness = require('./dsai-open-mindedness');
const adaptability = require('./dsai-adaptability');
const versatility = require('./dsai-versatility');
const resourcefulness = require('./dsai-resourcefulness');
const ingenuity = require('./dsai-ingenuity');
const cleverness = require('./dsai-cleverness');
const intelligence_score = require('./dsai-intelligence-score');
const smartness = require('./dsai-smartness');
const brightness_score = require('./dsai-brightness-score');
const wit = require('./dsai-wit');
const humour = require('./dsai-humour');
const playfulness = require('./dsai-playfulness');
const cheerfulness = require('./dsai-cheerfulness');
const merriment = require('./dsai-merriment');
const laughter_score = require('./dsai-laughter-score');
const smile_score = require('./dsai-smile-score');
const delight = require('./dsai-delight');
const bliss = require('./dsai-bliss');
const euphoria = require('./dsai-euphoria');
const elation = require('./dsai-elation');
const exhilaration = require('./dsai-exhilaration');
const thrill_score = require('./dsai-thrill-score');
const excitement = require('./dsai-excitement');
const anticipation = require('./dsai-anticipation');
const eagerness = require('./dsai-eagerness');
const keenness = require('./dsai-keenness');
const willingness = require('./dsai-willingness');
const preparedness = require('./dsai-preparedness');
const vigilance = require('./dsai-vigilance');
const watchfulness = require('./dsai-watchfulness');
const carefulness = require('./dsai-carefulness');
const caution = require('./dsai-caution');
const prudence = require('./dsai-prudence');
const diligence = require('./dsai-diligence');
const thoroughness = require('./dsai-thoroughness');
const meticulousness = require('./dsai-meticulousness');
const precision_score = require('./dsai-precision-score');
const accuracy_score = require('./dsai-accuracy-score');
const exactness = require('./dsai-exactness');
const neatness = require('./dsai-neatness');
const orderliness = require('./dsai-orderliness');
const system_score = require('./dsai-system-score');
const method_score = require('./dsai-method-score');
const routine_score = require('./dsai-routine-score');
const habit_score = require('./dsai-habit-score');
const ritual_score = require('./dsai-ritual-score');
const structure_score = require('./dsai-structure-score');
const framework_score = require('./dsai-framework-score');
const process_score = require('./dsai-process-score');
const workflow_score = require('./dsai-workflow-score');
const efficiency_score = require('./dsai-efficiency-score');
const effectiveness = require('./dsai-effectiveness');
const output_score = require('./dsai-output-score');
const throughput_score = require('./dsai-throughput-score');
const quality_score = require('./dsai-quality-score');
const standard_score = require('./dsai-standard-score');
const craft_score = require('./dsai-craft-score');
const technique = require('./dsai-technique');
const form_score = require('./dsai-form-score');
const style_score = require('./dsai-style-score');
const flair = require('./dsai-flair');
const panache = require('./dsai-panache');
const elegance = require('./dsai-elegance');
const grace_score = require('./dsai-grace-score');
const poise = require('./dsai-poise');
const composure = require('./dsai-composure');
const demeanour = require('./dsai-demeanour');
const bearing = require('./dsai-bearing');
const charisma = require('./dsai-charisma');
const charm_score = require('./dsai-charm-score');
const magnetism = require('./dsai-magnetism');
const influence_score = require('./dsai-influence-score');
const persuasion = require('./dsai-persuasion');
const negotiation = require('./dsai-negotiation');
const diplomacy = require('./dsai-diplomacy');
const tact = require('./dsai-tact');
const finesse = require('./dsai-finesse');
const subtlety = require('./dsai-subtlety');
const nuance = require('./dsai-nuance');
const delicacy = require('./dsai-delicacy');
const sensitivity_score = require('./dsai-sensitivity-score');
const attunement = require('./dsai-attunement');
const resonance = require('./dsai-resonance');
const harmony_score = require('./dsai-harmony-score');
const concord = require('./dsai-concord');
const unity_score = require('./dsai-unity-score');
const cohesion = require('./dsai-cohesion');
const solidarity = require('./dsai-solidarity');
const fellowship = require('./dsai-fellowship');
const camaraderie = require('./dsai-camaraderie');
const companionship = require('./dsai-companionship');
const togetherness = require('./dsai-togetherness');
const kinship = require('./dsai-kinship');
const brotherhood = require('./dsai-brotherhood');
const sisterhood = require('./dsai-sisterhood');
const neighbour_score = require('./dsai-neighbour-score');
const village_score = require('./dsai-village-score');
const town_score = require('./dsai-town-score');
const city_score = require('./dsai-city-score');
const country_score = require('./dsai-country-score');
const world_score = require('./dsai-world-score');
const earth_score = require('./dsai-earth-score');
const nature_score = require('./dsai-nature-score');
const ocean_score = require('./dsai-ocean-score');
const forest_score = require('./dsai-forest-score');
const garden_score = require('./dsai-garden-score');
const river_score = require('./dsai-river-score');
const mountain_score = require('./dsai-mountain-score');
const sky_score = require('./dsai-sky-score');
const sun_score = require('./dsai-sun-score');
const moon_score = require('./dsai-moon-score');
const star_score = require('./dsai-star-score');
const rain_score = require('./dsai-rain-score');
const wind_score = require('./dsai-wind-score');
const snow_score = require('./dsai-snow-score');
const cloud_score = require('./dsai-cloud-score');
const storm_score = require('./dsai-storm-score');
const thunder_score = require('./dsai-thunder-score');
const lightning_score = require('./dsai-lightning-score');
const rainbow_score = require('./dsai-rainbow-score');
const sunrise_score = require('./dsai-sunrise-score');
const sunset_score = require('./dsai-sunset-score');
const dawn_score = require('./dsai-dawn-score');
const dusk_score = require('./dsai-dusk-score');
const twilight = require('./dsai-twilight');
const daylight_score = require('./dsai-daylight-score');
const morning_score = require('./dsai-morning-score');
const evening_score = require('./dsai-evening-score');
const night_score = require('./dsai-night-score');
const midday_score = require('./dsai-midday-score');
const midnight_score = require('./dsai-midnight-score');
const afternoon_score = require('./dsai-afternoon-score');
const spring_score = require('./dsai-spring-score');
const summer_score = require('./dsai-summer-score');
const autumn_score = require('./dsai-autumn-score');
const winter_score = require('./dsai-winter-score');
const season_score = require('./dsai-season-score');
const weather_score = require('./dsai-weather-score');
const climate_score = require('./dsai-climate-score');
const temperature_score = require('./dsai-temperature-score');
const humidity_score = require('./dsai-humidity-score');
const breeze_score = require('./dsai-breeze-score');
const frost_score = require('./dsai-frost-score');
const dew_score = require('./dsai-dew-score');
const mist_score = require('./dsai-mist-score');
const fog_score = require('./dsai-fog-score');
const hail_score = require('./dsai-hail-score');
const shade_score = require('./dsai-shade-score');
const light_score = require('./dsai-light-score');
const glow_score = require('./dsai-glow-score');
const sparkle_score = require('./dsai-sparkle-score');
const shine_score = require('./dsai-shine-score');
const radiance = require('./dsai-radiance');
const luminosity = require('./dsai-luminosity');
const brilliance = require('./dsai-brilliance');
const splendour = require('./dsai-splendour');
const grandeur = require('./dsai-grandeur');
const majesty = require('./dsai-majesty');
const dazzle = require('./dsai-dazzle');
const glitter_score = require('./dsai-glitter-score');
const shimmer = require('./dsai-shimmer');
const glimmer = require('./dsai-glimmer');
const flicker_score = require('./dsai-flicker-score');
const twinkle = require('./dsai-twinkle');
const beam_score = require('./dsai-beam-score');
const ray_score = require('./dsai-ray-score');
const halo_score = require('./dsai-halo-score');
const aura_score = require('./dsai-aura-score');
const scores = require('./dsai-scores');
const { Vault, redactSecrets } = require('./dsai-vault');
const { loadAllowedRoots } = require('./filesystem-mcp');
const {
  decideTaskRoute,
  getOutlookSendLimitation,
  isExplicitOutlookAppLaunch
} = require('./dsai-request-routing');

const host = '127.0.0.1';
const port = Number(process.env.DSAI_WEB_PORT || 8765);
const modelUrl = process.env.DSAI_MODEL_URL || 'http://127.0.0.1:8081';
const modelName = 'cst-qwen3-8b';
const webVersion = 680;
const pagePath = path.join(__dirname, 'dsai-web.html');
const maxBodyBytes = 512 * 1024;
const maxToolRounds = 8;
const maxToolCalls = 12;
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const allowedCapabilities = new Set(['browser', 'search', 'outlook', 'files', 'office', 'system', 'cloud']);
const learningDir = learning.learningDir();
const jobs = new Map();
const mcpRegistry = new McpRegistry();
// Inbuilt safe vault: encrypted credential store in the learning
// dir. The master passphrase is never stored; unlock keeps the key
// in this process's memory only, with auto-lock.
const vault = new Vault(learningDir);
let activeJobId = null;
// Model warm-up (web v65): first answer pays system-prompt prefill
// on CPU. One background 1-token request with the plain-chat prefix
// fills the prompt cache before the user asks, so their first
// reply starts writing sooner. Never blocks chat; state is honest
// in /api/status and Diagnostics.
let warmupState = 'not-started';
async function warmModel() {
  if (warmupState === 'warming' || warmupState === 'warm') return warmupState;
  if (activeJobId) return warmupState;
  warmupState = 'warming';
  try {
    const response = await fetch(`${modelUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: intent.buildSystemMessage([]) },
          { role: 'user', content: 'Hello' }
        ],
        max_tokens: 1,
        cache_prompt: true,
        id_slot: 0
      }),
      signal: AbortSignal.timeout(5 * 60 * 1000)
    });
    warmupState = response.ok ? 'warm' : 'failed';
  } catch {
    warmupState = 'failed';
  }
  return warmupState;
}

// System prompt is built per task, scoped to the capabilities the
// intent actually needs (web v52, tools/dsai-intent.js) — plain
// chat no longer pays for Outlook/Office/browser instructions.

// Learning helpers: capture a finished task, then reflect on it.
// Reflection is Gemini-as-teacher (tools/dsai-learning.js) when the user
// enabled the cloud capability and the trace passes the privacy gate;
// otherwise the local-only fallback proposes a lesson from a correction
// or a failure. Either way, proposals wait for user review — they are
// never auto-applied as active lessons.
async function reflectOnTrace(trace, job) {
  if (learning.readState(learningDir).learningPaused) return { status: 'paused', proposals: [] };
  const existingLessons = learning.loadLessons(learningDir);
  // Offline-first reflection: local proposals always come first, from
  // corrections, failures, and repeated tool patterns — no cloud call.
  // Gemini is only a second pass, online, approved, and never for a
  // private trace. If the internet drops mid-task, learning still happens.
  const local = learning.reflectLocally(trace, existingLessons);
  let proposals = learning.storeProposals(learningDir, local.proposals, trace.id);
  const prompt = local.geminiPrompt;
  if (!prompt) return { status: 'blocked-private', proposals };
  if (job.offline) return { status: 'offline-local-fallback', proposals };
  if (!job.capabilities.includes('cloud')) return { status: 'local-only', proposals };
  try {
    // Ensure the cloud connector is loaded (the feedback path can reach
    // here without the agent loop having loaded it).
    await mcpRegistry.getTools(['cloud']);
    const result = await mcpRegistry.callTool('cloud__reflect_on_task', { prompt, traceId: trace.id });
    if (result.isError) return { status: 'offline-local-fallback', proposals };
    const geminiLessons = learning.parseReflectionReply(result.text);
    proposals = [...proposals, ...learning.storeProposals(learningDir, geminiLessons, trace.id)];
    return { status: proposals.length ? 'proposed' : 'no-lesson', proposals };
  } catch {
    return { status: 'offline-local-fallback', proposals };
  }
}

async function finishLearning(job, outcome, answer, errorMessage) {
  // Password jobs (web v63) never enter learning traces.
  if (job.noPersist) return null;
  const latestUser = [...job.messages].reverse().find((m) => m.role === 'user');
  const trace = learning.captureTrace({
    surface: 'web',
    scope: job.projectScope || 'global',
    project: job.project || null,
    request: latestUser ? latestUser.content : '',
    toolsUsed: job.toolsUsed || [],
    answer: answer || errorMessage || '',
    outcome,
    route: job.route ? job.route.route : null,
    feedback: job.feedback || null,
    correction: job.correction || null,
    durationMs: Date.now() - job.createdAt,
    lessonsApplied: job.lessonsApplied || []
  }, { learningDir });
  job.traceId = trace.id;
  // Self-improvement: the lessons this task used earn or lose confidence
  // from its outcome, so retrieval improves over time instead of just
  // accumulating lessons.
  learning.applyLessonOutcome(learningDir, trace.lessonsApplied, outcome);
  const reflection = await reflectOnTrace(trace, job);
  job.reflectionStatus = reflection.status;
  job.learnedFromThisTask = reflection.proposals.length > 0;
  job.proposalCount = reflection.proposals.length;
  return trace;
}

// A progress-only reply after the nudge cap (or in a follow-up job
// with no tool rounds yet) is a give-up, not an answer. Finish honestly
// incomplete: name the unfinished steps from the plan and the request,
// expose the give-up on the job (incomplete flag, unfinished steps,
// nudge/tool counts) so the UI shows it instead of a finished answer,
// and record the outcome as 'incomplete' — never 'completed' — so the
// stall is not learned from as a success.
async function finishIncomplete(job, narration, { progressNudges = 0, toolRounds = 0 } = {}) {
  const steps = Array.isArray(job.plan?.steps) ? job.plan.steps : [];
  // The plan was already made, so the remaining work is every step
  // after it: gather the evidence, do the work, verify the result.
  const unfinishedSteps = steps
    .filter((step) => step.role !== 'planner')
    .map((step) => ({ role: step.role, step: step.step }));
  const toolsText = (job.toolsUsed && job.toolsUsed.length)
    ? job.toolsUsed.join(', ')
    : 'no tools';
  const latestRequest = [...job.messages].reverse().find((m) =>
    m.role === 'user' && !String(m.content || '').startsWith('Continue the task now:')
  )?.content || '';
  const answer = [
    'DSAI could not finish this task. It stopped with only a progress update or a bare error report instead of a final result.',
    `Tools used: ${toolsText}.`,
    unfinishedSteps.length
      ? `Still to do: ${unfinishedSteps.map((step) => `[${step.role}] ${step.step}`).join(' ')}`
      : 'Still to do: finish the work the request asked for and give the final result.',
    latestRequest ? `The request was: "${latestRequest}"` : ''
  ].filter(Boolean).join(' ');
  updateJob(job, 'incomplete', {
    answer,
    incomplete: true,
    unfinishedSteps,
    progressNudges,
    toolRounds
  });
  await finishLearning(job, 'incomplete', answer);
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function readJson(request, limitBytes = maxBodyBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;

    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(chunk);
      }
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function isAllowedOrigin(request) {
  const origin = request.headers.origin;
  return !origin || origin === `http://${request.headers.host}`;
}

// The launchers record which model they started (and why) in a small
// state file; the watcher updates it across auto-switch step-ups.
// Reading it is best-effort: a missing or corrupt file just means
// "unknown", never an error page.
function modelStatePath() {
  if (process.env.DSAI_MODEL_STATE_FILE) return process.env.DSAI_MODEL_STATE_FILE;
  if (process.env.LOCALAPPDATA) {
    return path.join(process.env.LOCALAPPDATA, 'DSAI', 'model-state.json');
  }
  return path.join(learningDir, 'model-state.json');
}

function readModelState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(modelStatePath(), 'utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      state: typeof parsed.state === 'string' ? parsed.state : null,
      modelKey: typeof parsed.modelKey === 'string' ? parsed.modelKey : null,
      modelLabel: typeof parsed.modelLabel === 'string' ? parsed.modelLabel : null,
      message: typeof parsed.message === 'string' ? parsed.message.slice(0, 500) : null,
      freeRamGiB: Number.isFinite(parsed.freeRamGiB) ? parsed.freeRamGiB : null,
      autoSwitch: parsed.autoSwitch === true,
      speculative: parsed.speculative === true,
      manual: parsed.manual === true,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null
    };
  } catch {
    return null;
  }
}

async function getModelInfo() {
  const state = readModelState();
  let ready = false;
  let serverModel = null;
  try {
    const response = await fetch(`${modelUrl}/v1/models`, { signal: AbortSignal.timeout(3000) });
    if (response.ok) {
      const result = await response.json();
      const entry = Array.isArray(result.data)
        ? result.data.find((model) => model.id === modelName)
        : null;
      ready = Boolean(entry);
      if (entry) serverModel = modelSwitch.modelFromServerMeta(entry.meta);
    }
  } catch {
    ready = false;
  }
  // The alias is fixed whichever model is loaded, so identify the
  // running model from server metadata first, then the state file.
  const catalogModel = serverModel
    || (state && state.modelKey ? modelSwitch.modelByKey(state.modelKey) : null);
  return {
    ready,
    key: catalogModel ? catalogModel.key : null,
    label: catalogModel ? catalogModel.label : (state ? state.modelLabel : null),
    state: ready ? 'running' : (state ? state.state : null),
    message: state ? state.message : null,
    freeRamGiB: state ? state.freeRamGiB : null,
    autoSwitch: state ? state.autoSwitch : false,
    speculative: state ? state.speculative : false,
    manual: state ? state.manual : false,
    // Small ladder rungs (0.6B/1.7B) are a keep-it-alive fallback
    // while RAM is tight; the status line says so plainly.
    small: Boolean(catalogModel && catalogModel.fallback)
  };
}

let modelInfoCache = { at: 0, info: null };
async function cachedModelInfo() {
  if (modelInfoCache.info && Date.now() - modelInfoCache.at < 30000) {
    return modelInfoCache.info;
  }
  const info = await getModelInfo();
  modelInfoCache = { at: Date.now(), info };
  return info;
}

async function getModelStatus() {
  return (await getModelInfo()).ready;
}

function updateJob(job, state, details = {}) {
  job.state = state;
  job.updatedAt = Date.now();
  Object.assign(job, details);
  // Conversation persistence (web v36): a finished chat turn is saved
  // to the learning dir so a page refresh, restart, or auto-update
  // restart restores the conversation instead of losing it. Scheduled
  // automation is not a conversation and never overwrites it.
  if (state === 'complete' && !job.scheduled && !job.noPersist &&
      typeof job.answer === 'string' && job.answer &&
      Array.isArray(job.messages) && job.messages.length) {
    try {
      conversation.saveConversation(learningDir, [
        ...job.messages,
        { role: 'assistant', content: job.answer }
      ]);
    } catch { /* persistence must never fail a finished job */ }
  }
}

function waitForApproval(job, approval) {
  updateJob(job, 'approval_required', { approval });
  return new Promise((resolve) => {
    job.resolveApproval = resolve;
    job.approvalTimer = setTimeout(() => {
      if (job.state !== 'approval_required') return;
      job.resolveApproval = null;
      updateJob(job, 'processing', { approval: null });
      resolve({ approved: false, always: false });
    }, 3 * 60 * 1000);
  });
}

// Approval gate shared by model tool calls and harness-run browser
// steps. A category the user chose Always allow for runs without
// prompting; otherwise the prompt offers Allow once / Always allow /
// Decline, and Always allow remembers the category locally.
async function ensureApproved(job, publicName, label, args) {
  return ensureApprovedCategory(job, {
    category: permissions.categoryForTool(publicName),
    tool: publicName,
    label,
    args
  });
}

/*
 * Approval for a category (or a one-off site authorisation).
 * neverAlways hides the Always allow button and ignores it if
 * somehow sent — used for bank account reads, which prompt every
 * time. onAlways runs when the user chooses Always allow (for
 * per-site vault credential authorisations).
 */
async function ensureApprovedCategory(job, options) {
  const category = options.category || null;
  if (category && !options.neverAlways &&
      permissions.isAlwaysAllowed(learningDir, category)) {
    return true;
  }
  const decision = await waitForApproval(job, {
    tool: options.tool || category || 'automation',
    provider: (options.tool || 'automation').split('__', 1)[0],
    label: options.label,
    category,
    categoryLabel: category ? permissions.categoryLabel(category) : null,
    alwaysText: options.neverAlways ? null
      : options.alwaysText || (category
        ? `Always allow will remember: ${permissions.categoryRememberText(category)}. Revoke it anytime in the Permissions panel.`
        : null),
    arguments: options.args || {}
  });
  if (decision.approved && decision.always && !options.neverAlways) {
    if (category) permissions.rememberCategory(learningDir, category);
    if (options.onAlways) options.onAlways();
  }
  return decision.approved;
}

async function requestCompletion(messages, tools, lessonText = '', onPartial = null, cancelSignal = null, capabilities = []) {
  let response;
  try {
    const systemMessages = [{ role: 'system', content: intent.buildSystemMessage(capabilities, [answerStyle.STYLE_LINES[answerStyle.loadStyle(learningDir)], standing.standingPromptLine(learningDir)].filter(Boolean).join(' ')) }];
    const personaPrompt = persona.buildPersonaPrompt(persona.loadPersona(learningDir), persona.loadMemory(learningDir));
    if (personaPrompt) systemMessages.push({ role: 'system', content: personaPrompt });
    else {
      const memoryPrompt = persona.buildMemoryPrompt(persona.loadMemory(learningDir));
      if (memoryPrompt) systemMessages.push({ role: 'system', content: memoryPrompt });
    }
    // Context budget by rung (web v59): small rungs get a lean
    // history/lesson budget so prefill stays fast and the thread
    // stays coherent on modest hardware.
    const budget = modelSwitch.contextBudgetForModel((await cachedModelInfo()).key);
    const trimmedLesson = lessonText
      ? lessonText.slice(0, budget.lessonTokens * 4)
      : '';
    if (trimmedLesson) systemMessages.push({ role: 'system', content: trimmedLesson });
    response = await fetch(`${modelUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        messages: [...systemMessages, ...learning.trimMessagesForContext(messages, trimmedLesson, budget.historyTokens)],
        ...(tools.length ? { tools, tool_choice: 'auto' } : {}),
        max_tokens: budget.maxReplyTokens,
        temperature: answerStyle.temperatureFor(learningDir),
        // Prompt-prefix caching (roadmap 4): the system prompt, persona,
        // plan, and lessons are a stable prefix on every turn, and on CPU
        // re-processing them costs far more than writing a short reply.
        // cache_prompt asks llama.cpp to reuse the slot KV cache for the
        // unchanged prefix; id_slot pins chat to slot 0 (the launcher
        // runs a single slot, and jobs here are already serialised) so
        // the cache is still there next turn. Servers that do not know
        // these fields ignore them.
        cache_prompt: true,
        id_slot: 0,
        // Stream tokens so the chat shows the answer as it is written
        // instead of a spinner for the whole reply. On CPU inference
        // that is the difference between "working" and "stuck".
        stream: true
      }),
      signal: cancelSignal
        ? AbortSignal.any([AbortSignal.timeout(10 * 60 * 1000), cancelSignal])
        : AbortSignal.timeout(10 * 60 * 1000)
    });
  } catch (error) {
    if (cancelSignal && cancelSignal.aborted) {
      throw Object.assign(new Error('Stopped by you.'), { cancelled: true });
    }
    const timedOut = error.name === 'TimeoutError';
    throw new Error(timedOut
      ? 'The local model took too long to respond. It may still be processing; check its status before retrying.'
      : 'Cannot reach the local model server. Start it, then retry.');
  }

  if (!response.ok) {
    const text = await response.text();
    if (/Failed to parse tool call arguments as JSON/i.test(text)) {
      throw new Error(
        'The local model could not format the next browser action, so that action was not run. Earlier steps may have changed the page; check Outlook before retrying. Try a shorter instruction or start a fresh chat.'
      );
    }
    throw new Error(`The local model returned HTTP ${response.status}: ${text.slice(0, 1000)}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream')) {
    // A server that ignores stream:true still works: plain JSON reply.
    let result;
    try {
      result = JSON.parse(await response.text());
    } catch {
      throw new Error('The local model returned an invalid response.');
    }
    const message = result.choices?.[0]?.message;
    if (!message || typeof message !== 'object') {
      throw new Error('The local model response did not contain a message.');
    }
    return message;
  }

  // Server-sent events: accumulate content and tool calls delta by delta.
  let content = '';
  const toolCallsByIndex = new Map();
  const decoder = new TextDecoder();
  let buffer = '';
  const handleEvent = (raw) => {
    const data = raw.split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('');
    if (!data || data === '[DONE]') return;
    let chunk;
    try {
      chunk = JSON.parse(data);
    } catch {
      return; // a malformed keep-alive chunk must not kill the reply
    }
    const delta = chunk.choices?.[0]?.delta;
    if (!delta) return;
    if (typeof delta.content === 'string' && delta.content) {
      content += delta.content;
      if (onPartial) onPartial(content);
    }
    for (const call of delta.tool_calls || []) {
      const index = call.index ?? 0;
      const existing = toolCallsByIndex.get(index) || {
        id: '', type: 'function', function: { name: '', arguments: '' }
      };
      if (call.id) existing.id = call.id;
      if (call.function?.name) existing.function.name += call.function.name;
      if (call.function?.arguments) existing.function.arguments += call.function.arguments;
      toolCallsByIndex.set(index, existing);
    }
  };
  try {
  for await (const part of response.body) {
    buffer += decoder.decode(part, { stream: true });
    let boundary;
    while ((boundary = buffer.indexOf('\n\n')) >= 0) {
      handleEvent(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
    }
  }
  } catch (error) {
    if (cancelSignal && cancelSignal.aborted) {
      throw Object.assign(new Error('Stopped by you.'), { cancelled: true });
    }
    throw error;
  }
  if (buffer.trim()) handleEvent(buffer);

  const toolCalls = [...toolCallsByIndex.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, call]) => call)
    .filter((call) => call.function.name);
  return {
    role: 'assistant',
    content: content || null,
    ...(toolCalls.length ? { tool_calls: toolCalls } : {})
  };
}

function normalizeToolArguments(call) {
  const args = call.function?.arguments;
  let parsed;
  if (typeof args === 'string') {
    try {
      parsed = JSON.parse(args);
    } catch {
      throw new Error(`The model returned invalid arguments for '${call.function?.name}'.`);
    }
  } else {
    parsed = args;
  }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  throw new Error(`The model returned invalid arguments for '${call.function?.name}'.`);
}


// ---- Verified browser completion -------------------------------------
// The harness owns browser completion claims. It records the observed
// page state from every browser tool result, runs media-play requests
// as a deterministic chain (search -> open matching video -> play ->
// verify), and checks the model's final reply against observed state
// before delivering it. A small model therefore cannot claim a song
// is playing when only the YouTube home page opened.
function recordBrowserState(job, publicName, result) {
  if (!publicName.startsWith('browser__')) return;
  const original = publicName.slice('browser__'.length);
  const state = browserVerify.parsePageState(result && result.text);
  if (state.url || state.title) {
    const previous = job.lastBrowserState;
    // A later sparse result (wait/screenshot reporting Page Title
    // "YouTube") must not clobber the substantive title already
    // observed for the same page (live v33 unconfirmed verdict).
    if (previous && state.url && previous.url === state.url &&
        browserVerify.isGenericTitle(state.title) &&
        !browserVerify.isGenericTitle(previous.title)) {
      state.title = previous.title;
      if ((previous.snapshot || '').length > (state.snapshot || '').length) {
        state.snapshot = previous.snapshot;
      }
    }
    job.lastBrowserState = state;
  }
  const mutating = !['browser_snapshot', 'browser_wait_for'].includes(original);
  job.browserMutatedSinceSnapshot = mutating
    ? true
    : false;
  if (!mutating && (state.url || state.title)) job.lastBrowserState = state;
}

async function harnessBrowserCall(job, originalName, args) {
  const publicName = `browser__${originalName}`;
  updateJob(job, 'processing', {
    stage: 'running_tool', stageStartedAt: Date.now(), toolName: publicName
  });
  job.toolsUsed = [...new Set([...(job.toolsUsed || []), publicName])];
  let result;
  try {
    // Raw text: harness snapshots never enter the model context, and
    // the 8,000-char model cap omitted the middle of real YouTube
    // snapshots — exactly where the video links live (v23 live fail).
    result = await mcpRegistry.callTool(publicName, args, { rawText: true });
  } catch (error) {
    result = { text: error.message, isError: true };
  }
  recordBrowserState(job, publicName, result);
  return result;
}

// Deterministic play chain: navigate to search results, open the
// best matching video (sponsored ads skipped, official top match
// preferred), start playback if paused, then verify from the
// observed page state. One approval covers the chain (skipped when
// the user always-allowed browser actions). Every step is logged
// to media-chain.log in the learning dir so a live failure is
// diagnosable from the log alone.
function logMediaStep(job, step) {
  const line = `${new Date().toISOString()} ${step}`;
  job.mediaLog = [...(job.mediaLog || []), line];
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.appendFileSync(path.join(learningDir, 'media-chain.log'), `${line}\n`);
  } catch { /* logging never blocks playback */ }
}

async function dismissBlockers(job, snapshotText) {
  let text = snapshotText;
  for (let attempt = 0; attempt < 2; attempt++) {
    const blocker = browserVerify.findBlockerButton(text);
    if (!blocker) break;
    logMediaStep(job, `dismissing blocker: ${blocker.kind} "${blocker.element}"`);
    const clicked = await harnessBrowserCall(job, 'browser_click', {
      element: blocker.element, ref: blocker.ref
    });
    if (clicked.isError) break;
    await harnessBrowserCall(job, 'browser_wait_for', { time: 1 });
    const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (snap.isError) break;
    text = snap.text;
  }
  return text;
}

// Ad state machine (v26 live: chain stopped in front of a
// skippable pre-roll ad with a visible Skip button). Poll the
// snapshot at short intervals; click Skip the moment it appears;
// wait out unskippable ads; a second ad restarts the same loop.
// Bounded by the cap — past it, return stuck so the reply can say
// plainly it's stuck on an ad. Never conclude paused/unconfirmed
// while an ad is on screen. Every step logged.
async function waitOutAds(job, snapshotText) {
  let text = snapshotText;
  let elapsed = 0;
  let sawAd = false;
  const adStartedAt = Date.now();
  let skipClickedAt = null;
  for (;;) {
    const ad = browserVerify.detectAdState(text);
    const action = browserVerify.planAdAction(ad, elapsed);
    if (action.kind === 'clear') {
      if (sawAd) {
        logMediaStep(job, `ad cleared after ~${elapsed}s of ad handling` +
          (skipClickedAt
            ? ` (skip clicked at +${((skipClickedAt - adStartedAt) / 1000).toFixed(1)}s, ` +
              `cleared ${((Date.now() - skipClickedAt) / 1000).toFixed(1)}s after the click)`
            : ' (no skip click needed)'));
        await captureMediaScreenshot(job, 'ad-cleared');
      }
      return { snapshotText: text, stuckOnAd: false };
    }
    sawAd = true;
    if (action.kind === 'give-up') {
      logMediaStep(job, `ad still playing after ${elapsed}s cap; giving up honestly`);
      return { snapshotText: text, stuckOnAd: true };
    }
    if (action.kind === 'click-skip') {
      // Skip is enabled NOW: click immediately, then verify on a
      // 1s cadence. A failed click retries on the very next poll
      // with a fresh snapshot/ref — never a long sleep.
      logMediaStep(job, `ad playing; Skip enabled, clicking "${action.element}" ` +
        `at +${((Date.now() - adStartedAt) / 1000).toFixed(1)}s`);
      const clicked = await harnessBrowserCall(job, 'browser_click', {
        element: action.element, ref: action.ref
      });
      if (clicked.isError) {
        logMediaStep(job, `skip click failed: ${String(clicked.text).slice(0, 160)}; retrying promptly`);
      } else {
        skipClickedAt = Date.now();
      }
      await harnessBrowserCall(job, 'browser_wait_for', { time: 1 });
      elapsed += 1;
    } else {
      logMediaStep(job, `ad playing, no Skip yet` +
        `${ad.skipInSeconds != null ? ` (skip in ~${ad.skipInSeconds}s)` : ''}` +
        `; waiting ${action.seconds}s (elapsed ${elapsed}s)`);
      await harnessBrowserCall(job, 'browser_wait_for', { time: action.seconds });
      elapsed += action.seconds;
    }
    const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (snap.isError) {
      logMediaStep(job, `snapshot during ad failed: ${String(snap.text).slice(0, 160)}`);
      return { snapshotText: text, stuckOnAd: true };
    }
    text = snap.text;
  }
}

// Bring the video tab to the front in the (CDP) Chrome so the
// user sees it and the player has focus — an unfocused background
// tab swallows keyboard play strategies and may block autoplay
// (v30 live: opened paused, strategies exhausted). Best-effort:
// any failure is logged, never fatal.
async function bringVideoTabToFront(job, candidate) {
  try {
    const listed = await harnessBrowserCall(job, 'browser_tabs', { action: 'list' });
    if (listed.isError) {
      logMediaStep(job, `tab list failed: ${String(listed.text).slice(0, 120)}`);
      return;
    }
    const tabs = browserVerify.parseTabsList(listed.text);
    const index = browserVerify.findVideoTabIndex(tabs, candidate?.videoId);
    logMediaStep(job, `tabs in Chrome: ${tabs.length}` +
      (index != null ? `; video tab is #${index}` : '; video tab not found in list'));
    if (index == null) return;
    const selected = await harnessBrowserCall(job, 'browser_tabs',
      { action: 'select', index });
    logMediaStep(job, selected.isError
      ? `tab select failed: ${String(selected.text).slice(0, 120)}`
      : `video tab #${index} brought to front`);
  } catch (error) {
    logMediaStep(job, `bring-to-front failed: ${String(error.message).slice(0, 120)}`);
  }
}

// Exhaust play strategies until verified playing (v24 live round
// two: video opened paused and stayed paused). One strategy at a
// time, re-snapshot + verify after each, bounded. Raw errors are
// logged only — never shown in chat.
async function ensurePlayback(job, mediaRequest, candidate, snapshotText) {
  let text = snapshotText;
  await bringVideoTabToFront(job, candidate);
  // Ads first: nothing else on the page means anything while a
  // pre-roll is on screen.
  const adResult = await waitOutAds(job, text);
  text = adResult.snapshotText;
  let verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
  if (verification.verified || adResult.stuckOnAd) {
    return { verification, snapshotText: text };
  }
  // Radio/playlist landing: reload as the clean single video.
  const landed = String(job.lastBrowserState?.url || '');
  if (/[?&](list|start_radio|index)=/.test(landed)) {
    logMediaStep(job, `stripping radio/playlist params: ${landed}`);
    const nav = await harnessBrowserCall(job, 'browser_navigate', {
      url: browserVerify.cleanWatchUrl(landed)
    });
    if (!nav.isError) {
      await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
      const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (!snap.isError) text = await dismissBlockers(job, snap.text);
      verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
      if (verification.verified) return { verification, snapshotText: text };
    } else {
      logMediaStep(job, `clean-url navigation failed: ${String(nav.text).slice(0, 160)}`);
    }
  }
  // Click strategies may be tried twice: the first click can
  // merely focus the player in a CDP tab, the second starts it.
  // Only ever planned while not verified playing, and keyboard
  // toggles stay single-shot so they cannot pause a playing video.
  const tried = new Map();
  const attemptKey = (a) => `${a.kind}:${a.element || a.key || ''}`;
  const attemptLimit = (a) =>
    (a.kind === 'click-play' || a.kind === 'click-player') ? 2 : 1;
  for (let round = 0; round < 10 && !verification.verified; round++) {
    const attempts = browserVerify.planPlayAttempts(text)
      .filter((a) => a.kind === 'wait' ||
        (tried.get(attemptKey(a)) || 0) < attemptLimit(a));
    if (!attempts.length) break;
    const attempt = attempts[0];
    tried.set(attemptKey(attempt), (tried.get(attemptKey(attempt)) || 0) + 1);
    logMediaStep(job, `play attempt: ${attempt.kind}` +
      `${attempt.element ? ` "${attempt.element}"` : ''}` +
      `${attempt.key ? ` key=${JSON.stringify(attempt.key)}` : ''}`);
    let result;
    if (attempt.kind === 'click-play' || attempt.kind === 'click-player' ||
        attempt.kind === 'skip-ad') {
      result = await harnessBrowserCall(job, 'browser_click', {
        element: attempt.element, ref: attempt.ref
      });
    } else if (attempt.kind === 'key') {
      result = await harnessBrowserCall(job, 'browser_press_key', { key: attempt.key });
    } else if (attempt.kind === 'navigate-autoplay') {
      result = await harnessBrowserCall(job, 'browser_navigate', {
        url: `${browserVerify.cleanWatchUrl(candidate.url)}&autoplay=1`
      });
    } else { // wait out a short unskippable ad
      result = await harnessBrowserCall(job, 'browser_wait_for', { time: attempt.seconds || 5 });
    }
    if (result.isError) {
      logMediaStep(job, `play attempt failed: ${String(result.text).slice(0, 160)}`);
      continue;
    }
    await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
    const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (snap.isError) {
      logMediaStep(job, `snapshot failed: ${String(snap.text).slice(0, 160)}`);
      break;
    }
    text = await dismissBlockers(job, snap.text);
    // A mid-chain ad (second pre-roll, post-autoplay ad) goes
    // through the same state machine before any conclusion.
    if (browserVerify.detectAdState(text).adPlaying) {
      const adResult = await waitOutAds(job, text);
      text = adResult.snapshotText;
      if (adResult.stuckOnAd) {
        verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
        break;
      }
    }
    verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    const progress = browserVerify.parseProgressSeconds(text);
    logMediaStep(job, `after ${attempt.kind}: ${verification.reason} ` +
      `playback=${verification.playback} progress=${progress === null ? 'unknown' : `${progress}s`}`);
    // Progress advancing between two snapshots is playing evidence
    // even when the Pause button never appears in the snapshot
    // (live v31 paused verdicts had no progress check).
    if (!verification.verified && progress !== null &&
        verification.reason !== 'title-not-observed' &&
        verification.reason !== 'ad-playing') {
      await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
      const again = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (!again.isError) {
        const advanced = browserVerify.progressAdvancing(text, again.text);
        logMediaStep(job, `progress check: ${progress}s -> ` +
          `${browserVerify.parseProgressSeconds(again.text)}s ` +
          `(${advanced ? 'advancing' : 'not advancing'})`);
        text = again.text;
        if (advanced && browserVerify.isWatchUrl(job.lastBrowserState?.url) &&
            !browserVerify.detectAdState(text).adPlaying) {
          verification = {
            verified: true, reason: 'verified-progress',
            url: job.lastBrowserState.url,
            title: job.lastBrowserState.title, playback: 'playing'
          };
          break;
        }
        verification = browserVerify.verifyMediaPlayback(
          mediaRequest, job.lastBrowserState);
      }
    }
    // After autoplay navigation the page is fresh: clicking play
    // there is a new attempt, not a repeat (autoplay AND click).
    if (attempt.kind === 'navigate-autoplay') {
      for (const key of [...tried.keys()]) {
        if (key.startsWith('click-')) tried.delete(key);
      }
    }
  }
  return { verification, snapshotText: text };
}

// Visible Chrome by default (live direction 2026-12-22: work in a
// mystery new browser confuses users). "Use my Chrome" is on for
// new installs; if the DSAI Chrome window is not running, the
// server launches it itself and waits for CDP — no paste, no
// manual step. Only a failed launch falls back to the built-in
// browser, with one plain sentence in the reply. An explicit
// toggle-off is respected silently.
async function resolveBrowserMode(job) {
  const settings = browserSettings.loadSettings(learningDir);
  job.browserSettings = settings;
  if (!settings.useMyChrome) {
    mcpRegistry.setBrowserCdpEndpoint(null);
    job.browserMode = 'built-in';
    return;
  }
  const ready = await browserSettings.ensureChromeReachable(settings, {
    log: (line) => logMediaStep(job, line)
  });
  if (ready.reachable) {
    mcpRegistry.setBrowserCdpEndpoint(browserSettings.cdpEndpoint(settings));
    job.browserMode = 'my-chrome';
    job.browserFallbackNote = browserSettings.visibleChromeNote();
    logMediaStep(job, `browser mode: user's Chrome via CDP (${ready.probe.browser || 'Chrome'}${ready.launched ? ', auto-launched' : ''})`);
  } else {
    mcpRegistry.setBrowserCdpEndpoint(null);
    job.browserMode = 'built-in-fallback';
    job.browserFallbackNote = browserSettings.fallbackNote(settings);
    logMediaStep(job, `browser mode: built-in fallback (CDP ${ready.probe.reason}, launched=${ready.launched})`);
  }
}

// Stage screenshot so the user (and anyone watching the shared DSAI
// tab) sees exactly what DSAI saw. Local only, bounded count/size,
// never blocks the chain.
async function captureMediaScreenshot(job, stage) {
  try {
    const result = await harnessBrowserCall(job, 'browser_take_screenshot', { type: 'png' });
    const image = result.images && result.images[0];
    if (result.isError || !image) {
      logMediaStep(job, `screenshot (${stage}) unavailable`);
      return;
    }
    const buffer = Buffer.from(image.data, 'base64');
    if (!buffer.length || buffer.length > 5 * 1024 * 1024) return;
    const dir = path.join(learningDir, 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    const file = `media-${stage}-${Date.now()}.png`;
    fs.writeFileSync(path.join(dir, file), buffer);
    const kept = fs.readdirSync(dir)
      .filter((name) => /^media-[\w-]+\.png$/.test(name)).sort();
    for (const old of kept.slice(0, Math.max(0, kept.length - 20))) {
      try { fs.unlinkSync(path.join(dir, old)); } catch { /* prune best-effort */ }
    }
    job.mediaScreenshot = { file, stage, at: Date.now(), url: `/api/screenshots/${file}` };
    logMediaStep(job, `screenshot (${stage}) saved: ${file} (${buffer.length} bytes)`);
  } catch (error) {
    logMediaStep(job, `screenshot (${stage}) failed: ${String(error.message).slice(0, 120)}`);
  }
}

/* ---- Remembered media corrections --------------------------------
 * "Not that one, the song" is stored locally (learning dir,
 * gitignored) keyed by title tokens, so the same ambiguity
 * resolves right next time — intent first, like an agent. */
function mediaPreferencesPath() {
  return path.join(learningDir, 'media-preferences.json');
}
function loadMediaPreferences() {
  try {
    const parsed = JSON.parse(fs.readFileSync(mediaPreferencesPath(), 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}
function saveMediaPreference(query, kind) {
  const prefs = loadMediaPreferences();
  prefs.byToken = prefs.byToken || {};
  for (const token of browserVerify.significantTokens(query)) {
    prefs.byToken[token] = { kind, query, at: Date.now() };
  }
  prefs.lastMedia = { query, at: Date.now() };
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.writeFileSync(mediaPreferencesPath(), JSON.stringify(prefs, null, 2));
  } catch { /* remembering never blocks playback */ }
}
function mediaPreferenceFor(query) {
  const prefs = loadMediaPreferences();
  for (const token of browserVerify.significantTokens(query)) {
    if (prefs.byToken && prefs.byToken[token]) return prefs.byToken[token];
  }
  return null;
}

function rememberLastMedia(query) {
  const prefs = loadMediaPreferences();
  prefs.lastMedia = { query, at: Date.now() };
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.writeFileSync(mediaPreferencesPath(), JSON.stringify(prefs, null, 2));
  } catch { /* remembering never blocks playback */ }
}


/* Adult-content routing (explicit request only, adult opt-in
 * gated): navigate/search on an adult site in the visible
 * browser — never YouTube, which bans it. No screenshot (no
 * explicit thumbnails in chat), no query in logs, age
 * verification left to the user. */

/* Seamless gate pause: one banner, user completes age/login/VPN
 * step in the visible Chrome window, DSAI polls and resumes
 * automatically. Never bypasses a gate. */
async function handleGate(job, snapshotText, siteName, retryUrl) {
  const gate = gates.classifyGate(snapshotText);
  if (!gate.kind || gate.kind === 'consent') {
    return { cleared: true, snapshotText };
  }
  logMediaStep(job, `gate: ${gate.kind} — pausing for user`);
  const result = await gates.waitForGateClear(snapshotText, {
    onGate: (kind) => updateJob(job, 'login_required', {
      loginPrompt: gates.gateBanner(kind, siteName)
    }),
    snapshot: async () => {
      const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
      return snap.isError ? snapshotText : snap.text;
    },
    retry: retryUrl
      ? async () => { await harnessBrowserCall(job, 'browser_navigate', { url: retryUrl }); }
      : null
  });
  updateJob(job, 'processing', { stage: 'thinking', loginPrompt: null });
  if (result.cleared && retryUrl) {
    try {
      gates.rememberGateCleared(learningDir, new URL(retryUrl).hostname, gate.kind);
    } catch { /* memory is best-effort */ }
    logMediaStep(job, `gate: ${gate.kind} cleared — resuming`);
  }
  return result;
}

async function openAdultSite(job, request) {
  const approved = await ensureApproved(
    job,
    'browser__browser_navigate',
    `This controls the browser to open ${request.site.name}` +
      (request.query ? ` and search for "${request.query}".` : '.'),
    { site: request.site.id }
  );
  if (!approved) return { declined: true };
  logMediaStep(job, 'adult site navigation (explicit request)');
  const result = await harnessBrowserCall(job, 'browser_navigate', { url: request.url });
  if (result.isError) return { verified: false };
  await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
  const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
  const gated = await handleGate(job, snap.text || '', request.site.name, request.url);
  const state = browserVerify.parsePageState(gated.snapshotText || snap.text || '');
  const verified = Boolean(state.url && state.url.includes(request.site.host.replace(/^www\./, '')));
  return { verified };
}

async function playMediaDeterministic(job, mediaRequest) {
  job.mediaChainAttempted = true;
  // Intent first: classify, biased by any remembered correction.
  mediaRequest.intent = browserVerify.classifyMediaIntent(
    mediaRequest.query, mediaPreferenceFor(mediaRequest.query));
  rememberLastMedia(mediaRequest.query);
  // Pick detail exists from the very start, so even a declined
  // or search-failed reply carries it (live: reply showed none).
  job.mediaPickDetail = browserVerify.formatPickDiagnostics(
    null, mediaRequest.intent);
  const approved = await ensureApproved(
    job,
    'browser__browser_navigate',
    `This controls the browser to search YouTube for "${mediaRequest.query}", open the matching video, and start playback.`,
    { query: mediaRequest.query, site: mediaRequest.site }
  );
  if (!approved) return { declined: true, verification: null };
  logMediaStep(job, `play request: "${mediaRequest.query}"`);

  // Bare titles search with music context ("shararat song") so a
  // TV serial sharing the name does not win the results page;
  // extraction/verification still match the user's title tokens.
  const searchQuery = browserVerify.mediaSearchQuery(mediaRequest.query, mediaRequest.intent);
  logMediaStep(job, `search query: "${searchQuery}"`);
  let result = await harnessBrowserCall(job, 'browser_navigate', {
    url: browserVerify.youtubeSearchUrl(searchQuery)
  });
  if (result.isError) {
    logMediaStep(job, `search navigation failed: ${String(result.text).slice(0, 200)}`);
    return { error: result.text, verification: null, stage: 'search-failed' };
  }
  await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
  result = await harnessBrowserCall(job, 'browser_snapshot', {});
  if (result.isError) return { error: result.text, verification: null, stage: 'search-failed' };
  let snapshotText = await dismissBlockers(job, result.text);
  const searchGate = await handleGate(job, snapshotText, 'YouTube',
    browserVerify.youtubeSearchUrl(searchQuery));
  snapshotText = searchGate.snapshotText;

  // Candidate extraction with lazy-load retry. Live failure (v28,
  // CDP signed-out Chrome, query "shararat"): results were visibly
  // on screen yet extraction found zero candidates — results may
  // render after the first snapshot, and signed-out layouts split
  // title text away from link names. Retry with wait + scroll +
  // fresh snapshot, logging diagnostics each attempt so
  // media-chain.log explains any future zero.
  let candidates = [];
  let bestCandidates = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    candidates = browserVerify.extractVideoCandidates(snapshotText, mediaRequest.query, mediaRequest.intent);
    const diag = browserVerify.candidateDiagnostics(snapshotText, mediaRequest.query, mediaRequest.intent);
    // Pick detail is set on every attempt, so every reply path —
    // playing, paused, unconfirmed, not-found — carries it.
    job.mediaPickDetail = browserVerify.formatPickDiagnostics(diag, mediaRequest.intent);
    if (candidates.length && !bestCandidates.length) bestCandidates = candidates;
    logMediaStep(job, `search attempt ${attempt + 1}: snapshot ${diag.snapshotChars} chars, ` +
      `${diag.watchLinks} watch link(s), ${diag.linkLines} link line(s), ` +
      `${diag.candidates} candidate(s), rejected ` +
      `sponsored=${diag.rejected.sponsored} noUrl=${diag.rejected.noUrl} ` +
      `noToken=${diag.rejected.noToken} nonVideo=${diag.rejected.nonVideo}` +
      `${diag.fallbackUsed ? ', raw-URL fallback used' : ''}; top: ` +
      (diag.top.map((c) => `"${c.title}" score=${c.score}` +
        (c.reasons && c.reasons.length ? ` [${c.reasons.join(', ')}]` : ''))
        .join('; ') || 'none'));
    // Settle only on a clean candidate. If only variants/
    // compilations extracted so far, the clean original may still
    // be lazy-loading below — scroll and look again before
    // settling for a variant (live v33 Eclipsa pick).
    if (candidates.some((c) => c.clean)) { bestCandidates = candidates; break; }
    if (attempt === 2) break;
    logMediaStep(job, candidates.length
      ? 'only variant/compilation/episode candidates so far; scrolling to seek a clean candidate'
      : 'no candidates yet; waiting and scrolling for lazy-loaded results');
    await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
    await harnessBrowserCall(job, 'browser_press_key', { key: 'PageDown' });
    await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
    result = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (result.isError) break;
    snapshotText = await dismissBlockers(job, result.text);
  }
  candidates = bestCandidates.length ? bestCandidates : candidates;
  await captureMediaScreenshot(job, 'search');
  if (!candidates.length) {
    return {
      verification: browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState),
      stage: 'search-no-video'
    };
  }

  let verification = null;
  let stage = 'search-no-video';
  const tryCandidates = candidates.slice(0, 2);
  for (let ci = 0; ci < tryCandidates.length; ci++) {
    const candidate = tryCandidates[ci];
    logMediaStep(job, `trying candidate "${candidate.title}" ${candidate.url}`);
    // Click the snapshot ref when we have one; fall back to direct
    // navigation when the click errors or lands anywhere that is
    // not this video's watch page.
    let opened = false;
    if (candidate.ref) {
      const clicked = await harnessBrowserCall(job, 'browser_click', {
        element: candidate.element, ref: candidate.ref
      });
      if (clicked.isError) {
        logMediaStep(job, `click failed (${String(clicked.text).slice(0, 160)}); navigating directly`);
      } else {
        await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
        const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
        if (!snap.isError) snapshotText = snap.text;
        opened = Boolean(job.lastBrowserState &&
          String(job.lastBrowserState.url || '').includes(`v=${candidate.videoId}`));
        if (!opened) logMediaStep(job, 'click did not land on the video; navigating directly');
      }
    }
    if (!opened) {
      result = await harnessBrowserCall(job, 'browser_navigate', { url: candidate.url });
      if (result.isError) {
        logMediaStep(job, `direct navigation failed: ${String(result.text).slice(0, 160)}`);
        continue;
      }
      await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
      result = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (result.isError) continue;
      snapshotText = result.text;
    }
    snapshotText = await dismissBlockers(job, snapshotText);
    // The user must see the video tab, playing or not.
    await bringVideoTabToFront(job, candidate);
    verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    // Watch title may not have populated yet (Page Title still
    // "YouTube", heading not rendered): wait and re-snapshot
    // before judging title-not-observed (live v33).
    for (let retry = 0; retry < 2 &&
        verification.reason === 'title-not-observed'; retry++) {
      logMediaStep(job, 'watch title not observed yet; waiting and re-snapshotting');
      await harnessBrowserCall(job, 'browser_wait_for', { time: 3 });
      const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
      if (snap.isError) break;
      snapshotText = await dismissBlockers(job, snap.text);
      verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    }
    // Verify like an agent: if the opened page contradicts the
    // intent (wanted the song, landed on a TV episode), self-
    // correct once with the next-best candidate before reporting.
    if (browserVerify.titleContradictsIntent(
        verification.title, mediaRequest.intent) &&
        ci < tryCandidates.length - 1) {
      logMediaStep(job, `opened title "${verification.title}" contradicts ` +
        `intent=${mediaRequest.intent.kind}; self-correcting to next candidate`);
      continue;
    }
    const stageFor = (v) => v.verified ? 'playing'
      : v.reason === 'ad-playing' ? 'stuck-on-ad'
      : v.reason === 'paused' ? 'video-opened-paused'
      : v.reason === 'not-a-watch-page' ? 'video-not-opened'
      : 'video-opened-unconfirmed';
    stage = stageFor(verification);
    // Start playback: ads first (skip/wait state machine), then
    // exhaust play strategies, verifying after each. Runs on any
    // watch-page landing that isn't verified yet — an ad or a
    // title mismatch must not bail before playback is attempted
    // (v26 live: typo'd query + ad meant neither happened).
    if (!verification.verified && verification.reason !== 'not-a-watch-page') {
      const ensured = await ensurePlayback(job, mediaRequest, candidate, snapshotText);
      verification = ensured.verification;
      snapshotText = ensured.snapshotText;
      stage = stageFor(verification);
    }
    logMediaStep(job, `candidate result: ${verification.reason} ` +
      `url=${verification.url || 'none'} playback=${verification.playback}`);
    await captureMediaScreenshot(job, verification.verified ? 'playing' : stage);
    if (verification.verified) return { verification, stage };
  }
  return { verification, stage };
}


/* ---- Automation framework v1 -------------------------------------
 * Account tasks (LinkedIn digest, bank balance read-only, generic
 * account check) run as a deterministic harness chain: open site,
 * detect login, vault-fill only when the user authorised that
 * site, otherwise pause for the user to log in themselves
 * (MFA/OTP/CAPTCHA always pause), extract, verify, return the tab
 * to normal, reply with one short sentence. Passwords never enter
 * model context, replies, screenshots, or logs. */
function logAutomationStep(job, step) {
  const secrets = job.automationSecrets || [];
  const line = `${new Date().toISOString()} ` +
    redactSecrets(automation.maskAccountNumbers(step), secrets);
  job.automationLog = [...(job.automationLog || []), line];
  try {
    fs.mkdirSync(learningDir, { recursive: true });
    fs.appendFileSync(path.join(learningDir, 'automation.log'), `${line}\n`);
  } catch { /* logging never blocks automation */ }
}

async function runAutomationChain(job, request) {
  job.automationSecrets = [];
  if (request.needsSite || !request.url) {
    return automation.runAutomation(request, {
      navigate: async () => ({ isError: true }),
      snapshot: async () => ({ text: '', url: null }),
      click: async () => ({}), type: async () => ({}),
      wait: async () => {}, returnToNormal: async () => {}
    });
  }

  const approved = await ensureApprovedCategory(job, {
    category: 'account-read',
    tool: 'automation__account_read',
    neverAlways: request.financial === true,
    label: request.financial
      ? `This opens ${request.siteName} and reads your balances only — read-only, no transfers or payments are possible in this version. Bank checks ask every time.`
      : `This opens ${request.siteName} and reads what is new (notifications/messages) to summarise it in one sentence. Read-only.`,
    args: { site: request.siteName, recipe: request.recipeId }
  });
  if (!approved) {
    return {
      ok: false, state: 'declined',
      reply: `You declined, so ${request.siteName} was not checked.`
    };
  }

  // Vault credential for this origin, if unlocked and present.
  // First use per site prompts; Always allow remembers that exact
  // origin so DSAI does not ask again and again. Banks prompt each
  // login by default; remembering a bank is an explicit choice
  // after the warning in the prompt.
  let vaultEntry = null;
  let credentialAuthorised = false;
  const origin = new URL(request.url).origin;
  if (vault.unlocked) {
    vaultEntry = vault.findForUrl(request.url);
  }
  if (vaultEntry) {
    job.automationSecrets = [vaultEntry.password];
    if (permissions.isSiteCredentialAllowed(learningDir, origin)) {
      credentialAuthorised = true;
      logAutomationStep(job, `vault login authorised for ${origin} (remembered)`);
    } else {
      credentialAuthorised = await ensureApprovedCategory(job, {
        category: null,
        tool: 'automation__vault_login',
        label: request.financial
          ? `Use your saved ${request.siteName} login from the vault? Warning: this is a bank site. Always allow would remember this site and log in without asking next time; balances stay read-only and money cannot move. Revoke anytime in the Permissions panel.`
          : `Use your saved ${request.siteName} login from the vault? The password fills directly into the page and never appears in chat or logs.`,
        alwaysText: `Always allow will remember: vault login for ${new URL(origin).hostname} without asking each time. Revoke it anytime in the Permissions panel.`,
        args: { site: request.siteName, origin },
        onAlways: () => permissions.rememberSiteCredential(learningDir, origin)
      });
      if (!credentialAuthorised) {
        logAutomationStep(job, `vault login declined for ${origin}; pausing for manual login`);
        vaultEntry = null;
        job.automationSecrets = [];
      }
    }
  }

  const deps = {
    navigate: (url) => harnessBrowserCall(job, 'browser_navigate', { url }),
    snapshot: async () => {
      const result = await harnessBrowserCall(job, 'browser_snapshot', {});
      return {
        text: redactSecrets(result.text || '', job.automationSecrets),
        url: job.lastBrowserState ? job.lastBrowserState.url : null,
        isError: result.isError
      };
    },
    click: (target) => harnessBrowserCall(job, 'browser_click', {
      element: target.element, ref: target.ref
    }),
    type: async (target) => {
      // Harness fill: value goes to the page only. The tool result
      // is redacted before it can reach any record.
      const result = await harnessBrowserCall(job, 'browser_type', {
        element: target.element, ref: target.ref,
        text: target.text, submit: false
      });
      if (result && typeof result.text === 'string') {
        result.text = redactSecrets(result.text, job.automationSecrets);
      }
      return result;
    },
    wait: (seconds) => harnessBrowserCall(job, 'browser_wait_for', { time: seconds }),
    requestUserLogin: async (message) => {
      const vaultNote = vault.exists() && !vault.unlocked
        ? ' Your vault is locked — unlock it in the Vault panel if you want DSAI to fill the login next time.'
        : '';
      updateJob(job, 'login_required', { loginPrompt: message + vaultNote });
    },
    userLoginDone: () => job.loginDone === true,
    returnToNormal: async () => {
      // Back to normal: clear the account page from the tab.
      // Financial pages are never left open or screenshotted.
      await harnessBrowserCall(job, 'browser_navigate', { url: 'about:blank' });
    },
    beforeReturn: async () => {
      // Stage screenshot as evidence — never for financial pages.
      if (!request.financial) await captureMediaScreenshot(job, 'automation');
    },
    log: (line) => logAutomationStep(job, line),
    onStage: (state) => {
      if (job.state !== 'login_required' || state !== 'waiting-login') {
        updateJob(job, 'processing', {
          stage: `automation_${state}`, stageStartedAt: Date.now(),
          toolName: null, loginPrompt: null
        });
      }
    }
  };

  const result = await automation.runAutomation(request, deps, {
    vaultEntry: credentialAuthorised ? vaultEntry : null,
    credentialAuthorised
  });
  if (job.browserFallbackNote && result.reply) {
    result.reply = `${result.reply}\n\n${job.browserFallbackNote}`;
  }
  job.automationSecrets = [];
  return result;
}

// Final-answer gate: a media reply is composed by the harness from
// verified state; a general browser completion claim is checked
// against observed state (taking a fresh snapshot when the last
// action was never observed) and corrected when it cannot be
// confirmed. The model's wording never upgrades an unverified
// action into a completed one.
async function gateBrowserClaim(job, content, availableToolNames) {
  const mediaRequest = job.mediaRequest || null;
  if (mediaRequest) {
    let verification = browserVerify.verifyMediaPlayback(mediaRequest, job.lastBrowserState);
    if (!verification.verified && !job.mediaChainAttempted &&
        availableToolNames.has('browser__browser_navigate')) {
      const chain = await playMediaDeterministic(job, mediaRequest);
      if (chain.declined) {
        return {
          answer: `You declined the browser action, so "${mediaRequest.query}" was not played.` +
            (job.mediaPickDetail ? `\n\n${job.mediaPickDetail}` : ''),
          verification: null
        };
      }
      if (chain.verification) { verification = chain.verification; job.mediaStage = chain.stage; }
      else if (chain.error) {
        // Raw tool errors go to media-chain.log only, never chat.
        logMediaStep(job, `chain error (${chain.stage || 'unknown'}): ${String(chain.error).slice(0, 300)}`);
        return {
          answer: browserVerify.plainMediaFailure(mediaRequest.query, chain.stage) +
            (job.mediaPickDetail ? `\n\n${job.mediaPickDetail}` : ''),
          verification: null
        };
      }
    }
    const outcome = browserVerify.describeMediaOutcome(mediaRequest, verification, job.mediaStage);
    // Small pick detail in the reply itself: a live wrong pick is
    // self-explaining without digging in media-chain.log.
    const detail = job.mediaPickDetail ? `\n\n${job.mediaPickDetail}` : '';
    return {
      answer: `${outcome}${detail}` +
        (job.browserFallbackNote ? `\n\n${job.browserFallbackNote}` : ''),
      verification
    };
  }

  if (!browserVerify.claimsBrowserCompletion(content)) return { answer: content };
  const usedBrowser = (job.toolsUsed || []).some((tool) => tool.startsWith('browser__'));
  if (!usedBrowser) {
    return {
      answer: `${content}\n\nCorrection: no browser action actually ran for this request, so I can't confirm that happened.`,
      verification: { verified: false, reason: 'no-browser-action' }
    };
  }
  if (job.browserMutatedSinceSnapshot &&
      availableToolNames.has('browser__browser_snapshot')) {
    const result = await harnessBrowserCall(job, 'browser_snapshot', {});
    if (result.isError || !job.lastBrowserState || !job.lastBrowserState.url) {
      return {
        answer: `${content}\n\nCorrection: I couldn't verify the browser state after that action, so treat the claim above as unconfirmed.`,
        verification: { verified: false, reason: 'state-unobserved' }
      };
    }
  }
  return {
    answer: content,
    verification: {
      verified: Boolean(job.lastBrowserState && job.lastBrowserState.url),
      url: job.lastBrowserState ? job.lastBrowserState.url : null,
      title: job.lastBrowserState ? job.lastBrowserState.title : null
    }
  };
}

async function runAgent(job) {
  try {
    updateJob(job, 'processing', {
      stage: 'preparing_tools',
      stageStartedAt: Date.now(),
      toolName: null
    });
    let toolRounds = 0;
    let toolCallCount = 0;
    let progressNudges = 0;
    job.toolsUsed = [];
    const latestRequest = [...job.messages].reverse().find((m) => m.role === 'user')?.content || '';
    // Agent thinking (web v56): intent first for every task type,
    // with a stated interpretation — the media-pick maths applied
    // everywhere, not just to song picks.
    job.agent = agentThinking.classifyTask(latestRequest);
    // General correction memory: "no, I meant ..." is stored
    // against the previous task type and fed into later tasks of
    // that type. Media keeps its own richer replay path below.
    const genericCorrection = browserVerify.parseMediaCorrection(latestRequest)
      ? null
      : agentThinking.parseCorrection(latestRequest);
    if (genericCorrection) {
      const lastType = agentThinking.loadCorrections(learningDir).lastType;
      if (lastType) {
        agentThinking.recordCorrection(learningDir, lastType, genericCorrection.meant);
        const answer = `Got it — remembered for ${lastType} tasks: ${genericCorrection.meant}. ` +
          'Ask again and I will do it that way. (Stored only on this computer.)';
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'completed', answer);
        return;
      }
    }
    agentThinking.noteTaskType(learningDir, job.agent.type);
    // Intent first (web v52): deterministic answers below run
    // before any MCP server starts, and tool schemas are loaded
    // only for capabilities this request actually calls for.
    // Plain chat on a small rung stays fast and unconfused.
    let tools = [];
    let availableToolNames = new Set();
    const loadTools = async () => {
      const needed = intent.neededCapabilities(job.messages, job.capabilities);
      const browserChain = latestRequest.length <= 200 && (
        automation.detectAutomationRequest(latestRequest) ||
        adultSites.detectAdultRequest(latestRequest) ||
        browserVerify.detectMediaPlayRequest(latestRequest) ||
        browserVerify.parseMediaCorrection(latestRequest) ||
        multipart.parsePopulationTask(latestRequest));
      if (browserChain && job.capabilities.includes('browser') &&
          !needed.includes('browser')) {
        needed.push('browser');
      }
      job.toolCapabilities = needed;
      if (needed.includes('browser')) await resolveBrowserMode(job);
      tools = needed.length ? await mcpRegistry.getTools(needed) : [];
      availableToolNames = new Set(tools.map((tool) => tool.function.name));
    };
    // Companion relationship memory (web v37): "remember that ..." /
    // "forget ..." with companion mode on is handled deterministically
    // by the harness — stored exactly, confirmed in one line, no model
    // call. Persona-gated so work tasks are never hijacked.
    const memoryCommand = persona.detectMemoryCommand(latestRequest);
    if (memoryCommand) {
      let answer;
      if (memoryCommand.action === 'remember') {
        const result = persona.addMemoryNote(learningDir, memoryCommand.text);
        answer = result.duplicate
          ? `I already remember that: ${result.added.text}.`
          : `Got it — I'll remember: ${result.added.text}. (Stored only on this computer; see Companion panel.)`;
      } else {
        const result = persona.removeMemoryNote(learningDir, memoryCommand.text);
        answer = result.removed.length
          ? `Forgotten: ${result.removed.map((n) => n.text).join('; ')}.`
          : `I don't have anything remembered matching "${memoryCommand.text}".`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Deterministic recall + capabilities: latest-request intent
    // resets context (no bleed from previous task), no model guess.
    const recall = persona.detectRecallQuestion(latestRequest);
    if (recall) {
      const answer = persona.answerRecall(persona.loadMemory(learningDir), recall);
      if (answer) {
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'completed', answer);
        return;
      }
    }
    // What's new (web v100): recent PROGRESS headings.
    if (/^(what'?s new|what is new|recent updates|changelog)[.!?]?$/i.test(latestRequest)) {
      let answer = `You are running DSAI Ultra web v${webVersion}.`;
      try {
        const progress = fs.readFileSync(
          path.join(__dirname, '..', 'PROGRESS.md'), 'utf8');
        const headings = [...progress.matchAll(/^## (.+)$/gm)]
          .slice(0, 8).map((m) => `- ${m[1]}`);
        if (headings.length) {
          answer += `\n\nRecent improvements:\n${headings.join('\n')}`;
        }
      } catch { /* progress file optional */ }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Search memory (web v97): lessons + notes, exact, no model.
    const memorySearch = latestRequest.match(
      /^(?:search memory|search your memory|what do you know about)[:\s]+(.+?)[.!?]?$/i);
    if (memorySearch && latestRequest.length <= 160) {
      const query = memorySearch[1].trim();
      const lessons = learning.retrieveLessons(
        { request: query }, { learningDir });
      const notes = todo.loadItems(learningDir).filter((i) => i.kind === 'note' &&
        i.text.toLowerCase().includes(query.toLowerCase()));
      const lines = [];
      if (lessons.length) {
        lines.push('From what I have learned:',
          ...lessons.map((l, i) => `${i + 1}. ${l.text}`));
      }
      if (notes.length) {
        lines.push('', 'From your notes:', ...notes.map((n) => `- ${n.text}`));
      }
      const answer = lines.length
        ? lines.join('\n')
        : `Nothing in my memory matches "${query}" yet.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Export organiser (web v114).
    if (/^export (my )?(organiser|lists|data)[.!?]?$/i.test(latestRequest)) {
      const sections = ['# DSAI organiser export', ''];
      sections.push(todo.formatList(todo.loadItems(learningDir)), '');
      sections.push(todo.formatShopping(todo.loadItems(learningDir)), '');
      sections.push(countdowns.formatCountdowns(
        countdowns.loadCountdowns(learningDir)), '');
      sections.push(expenses.monthSummary(
        expenses.loadExpenses(learningDir)), '');
      sections.push(journal.formatRecent(journal.loadJournal(learningDir), 20), '');
      sections.push(subs.formatSubs(subs.loadSubs(learningDir)), '');
      sections.push(warranty.formatWarranties(
        warranty.loadWarranties(learningDir)), '');
      sections.push(plants.formatPlants(plants.loadPlants(learningDir)), '');
      sections.push(maintenance.formatMaintenance(
        maintenance.loadMaintenance(learningDir)), '');
      sections.push(savings.formatSavings(savings.loadSavings(learningDir)), '');
      sections.push(debts.formatDebts(debts.loadDebts(learningDir)), '');
      sections.push(lent.formatLent(lent.loadLent(learningDir)), '');
      sections.push(inventory.formatInventory(
        inventory.loadInventory(learningDir)), '');
      sections.push(scores.formatSummary(scores.summarise(learningDir), scores.loggingStreak(learningDir)));
      const answer = sections.join('\n');
      job.noPersist = true;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weekly review (web v135): all trackers in one exact summary.
    if (/^(weekly review|my week|week in review)[.!?]?$/i.test(latestRequest)) {
      const lines = ['**Your week**'];
      const habitList = habits.loadHabits(learningDir);
      if (habitList.length) {
        lines.push('', '**Habits**',
          ...habitList.map((h) => `- ${h.name}: ${habits.streakFor(h.days)}-day streak`));
      }
      const sleepAvg = sleep.weekAverage(sleep.loadSleep(learningDir));
      const moodAvg = mood.weekAverage(mood.loadMood(learningDir));
      const pages = reading.weekTotal(reading.loadReading(learningDir));
      const workoutSummary = workout.weekSummary(workout.loadWorkouts(learningDir));
      const wellbeing = [];
      if (sleepAvg) wellbeing.push(`sleep ${sleepAvg.toFixed(1)}h avg`);
      if (moodAvg) wellbeing.push(`mood ${moodAvg.toFixed(1)}/10 avg`);
      if (pages) wellbeing.push(`${pages} pages read`);
      if (workoutSummary) wellbeing.push(workoutSummary);
      const focusWeek = focusLog.weekTotal(focusLog.loadFocus(learningDir));
      if (focusWeek) wellbeing.push(`${focusWeek} focus minutes`);
      const screenWeek = screen.weekTotal(screen.loadScreen(learningDir));
      if (screenWeek) wellbeing.push(`${screenWeek} screen minutes`);
      if (wellbeing.length) lines.push('', `**Wellbeing**\n- ${wellbeing.join(' · ')}`);
      const scoreRows = scores.summarise(learningDir)
        .filter((r) => r.weekAverage != null);
      if (scoreRows.length) {
        const top = scoreRows[0];
        const low = scoreRows[scoreRows.length - 1];
        lines.push('', '**Scores**',
          `- ${scoreRows.length} tracked this week · highest ` +
          `${top.name} ${top.weekAverage.toFixed(1)}/10 · lowest ` +
          `${low.name} ${low.weekAverage.toFixed(1)}/10 ` +
          '(say "my scores" for all)');
      }
      lines.push('', expenses.monthSummary(expenses.loadExpenses(learningDir)));
      const answer = lines.join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Monthly review (web v143).
    if (/^(monthly review|my month|month in review)[.!?]?$/i.test(latestRequest)) {
      const lines = ['**Your month**', '',
        expenses.monthSummary(expenses.loadExpenses(learningDir))];
      const fuelMonth = fuel.monthSummary(fuel.loadFuel(learningDir));
      if (fuelMonth) {
        lines.push('', `Fuel: $${fuelMonth.cost.toFixed(2)} across ${fuelMonth.fills} fills.`);
      }
      lines.push('', subs.formatSubs(subs.loadSubs(learningDir)));
      lines.push('', savings.formatSavings(savings.loadSavings(learningDir)));
      const answer = lines.join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Search organiser (web v149): lists, journal, countdowns.
    const organiserSearch = latestRequest.match(
      /^search (?:my )?(?:organiser|lists)[:\s]+(.+?)[.!?]?$/i);
    if (organiserSearch && latestRequest.length <= 160) {
      const query = organiserSearch[1].trim().toLowerCase();
      const hits = [];
      for (const item of todo.loadItems(learningDir)) {
        if (item.text.toLowerCase().includes(query)) {
          hits.push(`- [${item.kind}] ${item.text}`);
        }
      }
      for (const entry of journal.loadJournal(learningDir)) {
        if (entry.text.toLowerCase().includes(query)) {
          hits.push(`- [journal ${entry.date}] ${entry.text}`);
        }
      }
      for (const c of countdowns.loadCountdowns(learningDir)) {
        if (c.name.toLowerCase().includes(query)) {
          hits.push(`- [countdown] ${c.name}: ${countdowns.effectiveDate(c)}`);
        }
      }
      const answer = hits.length
        ? `Found ${hits.length} match${hits.length === 1 ? '' : 'es'}:\n${hits.slice(0, 20).join('\n')}`
        : `Nothing in your organiser matches "${organiserSearch[1].trim()}".`;
      job.noPersist = true;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Data stats (web v150).
    if (/^(data stats|my data|how much data)[.!?]?$/i.test(latestRequest)) {
      const items = todo.loadItems(learningDir);
      const byKind = {};
      for (const item of items) byKind[item.kind] = (byKind[item.kind] || 0) + 1;
      const lines = [
        '**Your data on this computer**',
        `- Chats: ${conversation.listConversations(learningDir).chats.length}`,
        `- Lessons: ${learning.loadLessons(learningDir).length}`,
        `- Organiser items: ${items.length}` +
          (Object.keys(byKind).length
            ? ` (${Object.entries(byKind).map(([k, v]) => `${k} ${v}`).join(', ')})`
            : ''),
        `- Reminders: ${reminders.loadReminders(learningDir).filter((r) => !r.done).length} open`,
        `- Journal entries: ${journal.loadJournal(learningDir).length}`,
        `- Countdowns: ${countdowns.loadCountdowns(learningDir).length}`,
        `- Daily scores: ${scores.summarise(learningDir).length} kinds tracked`
      ];
      const answer = lines.join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Undo last organiser item (web v151).
    if (/^undo( last)?[.!?]?$/i.test(latestRequest)) {
      const removed = todo.removeLast(learningDir);
      const answer = removed
        ? `Undone: removed [${removed.kind}] ${removed.text}.`
        : 'Nothing to undo.';
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Clear a list kind (web v152).
    const clearKindMatch = latestRequest.match(
      /^clear (?:my )?(notes|ideas|goals|quotes|bookmarks|recipes|pantry|wishlist|packing|gift ideas|reading list)[.!?]?$/i);
    if (clearKindMatch) {
      const kindMap = {
        notes: 'note', ideas: 'idea', goals: 'goal', quotes: 'quote',
        bookmarks: 'bookmark', recipes: 'recipe', pantry: 'pantry',
        wishlist: 'wishlist', packing: 'packing',
        'gift ideas': 'gift', 'reading list': 'reading'
      };
      const kind = kindMap[clearKindMatch[1].toLowerCase()];
      const removed = todo.clearKind(learningDir, kind);
      const answer = `Cleared ${removed} ${clearKindMatch[1].toLowerCase()} item${removed === 1 ? '' : 's'}.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Random saved quote/gratitude (web v153).
    if (/^(random quote|a quote|inspire me)[.!?]?$/i.test(latestRequest)) {
      const pool = todo.loadItems(learningDir)
        .filter((i) => i.kind === 'quote' || i.kind === 'gratitude');
      const answer = pool.length
        ? pool[Math.floor(Math.random() * pool.length)].text
        : 'No saved quotes yet. Try "quote: less but better".';
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // On this day (web v154): journal entries from past years.
    if (/^on this day[.!?]?$/i.test(latestRequest)) {
      const today = journal.todayKey();
      const monthDay = today.slice(5);
      const entries = journal.loadJournal(learningDir)
        .filter((e) => e.date.slice(5) === monthDay && e.date !== today);
      const answer = entries.length
        ? ['On this day:', ...entries.map((e) => `- ${e.date}: ${e.text}`)].join('\n')
        : 'No journal entries from this day in past years yet.';
      job.noPersist = true;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Year review (web v157).
    if (/^(year review|my year|year in review)[.!?]?$/i.test(latestRequest)) {
      const year = String(new Date().getFullYear());
      const journalCount = journal.loadJournal(learningDir)
        .filter((e) => e.date.startsWith(year)).length;
      const expenseTotal = expenses.loadExpenses(learningDir)
        .filter((e) => e.date.startsWith(year))
        .reduce((sum, e) => sum + e.amount, 0);
      const habitDays = habits.loadHabits(learningDir)
        .reduce((sum, h) => sum + h.days.filter((d) => d.startsWith(year)).length, 0);
      const answer = [
        `**Your ${year} so far**`,
        `- Journal entries: ${journalCount}`,
        `- Expenses recorded: $${expenseTotal.toFixed(2)}`,
        `- Habit days: ${habitDays}`,
        `- Chats saved: ${conversation.listConversations(learningDir).chats.length}`,
        `- Lessons learned: ${learning.loadLessons(learningDir).length}`
      ].join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Keyboard shortcuts (web v183).
    if (/^(shortcuts|keyboard shortcuts)[.!?]?$/i.test(latestRequest)) {
      const answer = [
        '**Keyboard shortcuts**',
        '- Ctrl/Cmd+K: focus the message box',
        '- Ctrl/Cmd+Shift+O: new chat',
        '- Enter: send · Shift+Enter: new line',
        '- Escape: stop the current reply / close menus'
      ].join('\n');
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    if (multipart.detectCapabilitiesQuestion(latestRequest)) {
      const answer = multipart.capabilitiesAnswer();
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Password tools (web v63): generated on-device, shown once,
    // never stored — job.noPersist keeps it out of saved chats and
    // learning traces.
    const passwordRequest = passwordTools.parsePasswordRequest(latestRequest);
    if (passwordRequest) {
      job.noPersist = true;
      let answer;
      if (passwordRequest.action === 'strength') {
        const result = passwordTools.passwordStrength(passwordRequest.password);
        answer = `Strength: ${result.label} (about ${result.bits} bits). ${result.advice}` +
          (result.penalties && result.penalties.length ? ` Weak spots: ${result.penalties.join(', ')}.` : '') +
          '\n\nThis check was not saved. Still, avoid typing real passwords into any chat.';
      } else if (passwordRequest.action === 'passphrase') {
        answer = `Here is a passphrase generated on this computer:\n\n\`${passwordTools.generatePassphrase(passwordRequest.words)}\`\n\n` +
          'It is not saved anywhere — copy it into the vault or your password manager now. Refreshing this page clears it from view.';
      } else {
        answer = `Here is a ${passwordRequest.length}-character password generated on this computer:\n\n\`${passwordTools.generatePassword(passwordRequest.length)}\`\n\n` +
          'It is not saved anywhere — copy it into the vault or your password manager now. Refreshing this page clears it from view.';
      }
      updateJob(job, 'complete', { answer });
      return;
    }
    // Text tools (web v66): count/reading-time/extractive summary,
    // deterministic and offline, including attached text.
    const textRequest = textTools.parseTextRequest(latestRequest);
    if (textRequest && textRequest.text) {
      let answer;
      if (textRequest.action === 'count') {
        answer = textTools.formatStats(textTools.textStats(textRequest.text));
      } else {
        const summary = textTools.extractiveSummary(textRequest.text);
        answer = summary
          ? `Summary (the text's own key sentences, picked on this computer):\n\n${summary}`
          : 'That text is too short to summarise — it needs a few full sentences.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Habit streaks (web v68): deterministic, local, no guilt.
    const habitRequest = habits.parseHabitRequest(latestRequest);
    if (habitRequest && (habitRequest.action !== 'maybe-record' ||
        habits.loadHabits(learningDir).some(
          (h) => h.name.toLowerCase() === habitRequest.name.toLowerCase()))) {
      let answer;
      if (habitRequest.action === 'list') {
        answer = habits.formatHabits(habits.loadHabits(learningDir));
      } else if (habitRequest.action === 'track') {
        habits.trackHabit(learningDir, habitRequest.name);
        answer = `Tracking habit: ${habitRequest.name}. Say "I did ${habitRequest.name} today" to record a day.`;
      } else {
        const result = habits.recordHabit(learningDir, habitRequest.name);
        answer = result.already
          ? `${result.name} is already recorded for today — ${result.streak}-day streak.`
          : `Recorded: ${result.name} today. That's a ${result.streak}-day streak (${result.total} day${result.total === 1 ? '' : 's'} total).`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Answer style (web v70): brief/normal/detailed, persisted.
    const styleRequest = answerStyle.parseStyleRequest(latestRequest);
    if (styleRequest) {
      answerStyle.saveStyle(learningDir, styleRequest);
      const answer = styleRequest === 'brief'
        ? 'Brief answers on — I will lead with the answer and keep it short. Say "normal answers" to undo.'
        : styleRequest === 'detailed'
          ? 'Detailed answers on — reasoning and caveats included. Say "normal answers" to undo.'
          : 'Normal answer style restored.';
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Command help (web v78): discoverability for exact commands.
    if (commandsHelp.detectCommandsRequest(latestRequest)) {
      const answer = commandsHelp.commandsAnswer();
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // System info (web v79): straight from the OS, no model call.
    if (systemInfoTools.detectSystemRequest(latestRequest)) {
      const answer = systemInfoTools.formatSystemInfo(
        systemInfoTools.systemInfo(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Quiz me (web v80): recall practice from active lessons.
    const quizRequest = quizTools.detectQuizRequest(latestRequest);
    if (quizRequest) {
      let answer;
      if (quizRequest === 'answer') {
        const quiz = quizTools.loadQuiz(learningDir);
        answer = quiz
          ? `The missing word was **${quiz.answer}**.\n\nLesson: ${quiz.lesson}`
          : 'No quiz is waiting. Say "quiz me" to start one.';
      } else {
        const quiz = quizTools.makeQuiz(learning.loadLessons(learningDir));
        if (!quiz) {
          answer = 'No lessons to quiz from yet — they build up as we work together. Check Settings → Learning.';
        } else {
          quizTools.saveQuiz(learningDir, quiz);
          answer = `Fill in the blank from a lesson DSAI learned:\n\n> ${quiz.question}\n\nSay "show answer" when ready.`;
        }
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Standing instructions (web v82).
    const standingRequest = standing.parseStandingRequest(latestRequest);
    if (standingRequest) {
      let answer;
      if (standingRequest.action === 'list') {
        const list = standing.loadStanding(learningDir);
        answer = list.length
          ? `Standing instructions:\n${list.map((i, n) => `${n + 1}. ${i}`).join('\n')}\nSay "clear standing instruction N" to remove one.`
          : 'No standing instructions. Try "standing instruction: always use Australian spelling".';
      } else if (standingRequest.action === 'add') {
        const added = standing.addStanding(learningDir, standingRequest.text);
        answer = `Standing instruction saved: ${added}. It now applies to every chat (stored only on this computer).`;
      } else if (standingRequest.index) {
        const removed = standing.clearStanding(learningDir, standingRequest.index);
        answer = removed ? `Removed standing instruction: ${removed}.` : 'That number was not found.';
      } else {
        const cleared = standing.clearStanding(learningDir, null);
        answer = cleared ? `Cleared ${cleared} standing instruction${cleared === 1 ? '' : 's'}.` : 'No standing instructions to clear.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weekly summary (web v84): deterministic local counts.
    if (briefing.detectWeeklyRequest(latestRequest)) {
      const items = todo.loadItems(learningDir);
      const weekAgo = Date.now() - 7 * 86400000;
      const answer = briefing.formatWeekly({
        habits: habits.loadHabits(learningDir),
        todosDone: items.filter((i) => i.kind === 'todo' && i.done).length,
        todosOpen: items.filter((i) => i.kind === 'todo' && !i.done).length,
        remindersDone: reminders.loadReminders(learningDir).filter((r) => r.done).length,
        lessonsThisWeek: learning.loadLessons(learningDir)
          .filter((l) => l.createdAt && Date.parse(l.createdAt) >= weekAgo).length
      });
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Text converters (web v87): CSV table, JSON, case.
    const convertRequest = textTools.parseConvertRequest(latestRequest);
    if (convertRequest && convertRequest.text) {
      let answer;
      if (convertRequest.action === 'csv-table') {
        const table = textTools.csvToMarkdown(convertRequest.text);
        answer = table || 'That does not look like CSV with a header row and at least one data row.';
      } else if (convertRequest.action === 'json') {
        try {
          answer = '```json\n' + JSON.stringify(JSON.parse(convertRequest.text), null, 2) + '\n```';
        } catch (error) {
          answer = `That is not valid JSON: ${error.message}`;
        }
      } else {
        answer = textTools.convertCase(convertRequest.text, convertRequest.mode);
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Countdowns (web v88).
    const countdownRequest = countdowns.parseCountdownRequest(latestRequest);
    if (countdownRequest) {
      let answer;
      if (countdownRequest.action === 'list') {
        answer = countdowns.formatCountdowns(countdowns.loadCountdowns(learningDir));
      } else if (countdownRequest.action === 'delete') {
        const list = countdowns.loadCountdowns(learningDir);
        const kept = list.filter(
          (c) => c.name.toLowerCase() !== countdownRequest.name.toLowerCase());
        countdowns.saveCountdowns(learningDir, kept);
        answer = kept.length < list.length
          ? `Deleted countdown: ${countdownRequest.name}.`
          : `No countdown named "${countdownRequest.name}".`;
      } else {
        const added = countdowns.addCountdown(
          learningDir, countdownRequest.name, countdownRequest.date,
          countdownRequest.annual);
        const days = countdowns.daysUntil(countdowns.effectiveDate(added));
        answer = `Countdown set: ${added.name} on ${countdowns.effectiveDate(added)}${added.annual ? ' (yearly)' : ''} (${days} days to go). It will show in your daily briefing.`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Expenses (web v95).
    const expenseRequest = expenses.parseExpenseRequest(latestRequest);
    if (expenseRequest) {
      let answer;
      if (expenseRequest.action === 'summary') {
        answer = expenses.monthSummary(expenses.loadExpenses(learningDir));
      } else if (expenseRequest.action === 'balance') {
        const prefix = new Date().toISOString().slice(0, 7);
        const month = expenses.loadExpenses(learningDir)
          .filter((e) => e.date.startsWith(prefix));
        const spent = month.filter((e) => e.amount > 0)
          .reduce((sum, e) => sum + e.amount, 0);
        const earned = -month.filter((e) => e.amount < 0)
          .reduce((sum, e) => sum + e.amount, 0);
        answer = `This month: earned ${expenses.money(earned)}, ` +
          `spent ${expenses.money(spent)}, net ${expenses.money(earned - spent)}.`;
      } else if (expenseRequest.action === 'income') {
        const added = expenses.addExpense(
          learningDir, -expenseRequest.amount, `income: ${expenseRequest.label}`);
        answer = `Income recorded: ${expenses.money(expenseRequest.amount)} from ${expenseRequest.label}.`;
      } else if (expenseRequest.action === 'all') {
        answer = expenses.allTimeSummary(expenses.loadExpenses(learningDir));
      } else {
        const added = expenses.addExpense(
          learningDir, expenseRequest.amount, expenseRequest.label);
        const total = expenses.monthSummary(expenses.loadExpenses(learningDir))
          .split('\n')[0];
        answer = `Recorded ${expenses.money(added.amount)} on ${added.label}. ${total}`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Water tracker (web v102).
    const waterRequest = water.parseWaterRequest(latestRequest);
    if (waterRequest) {
      const answer = waterRequest.action === 'status'
        ? `You have had ${water.loadWater(learningDir)[water.todayKey()] || 0} glasses of water today.`
        : `Logged. That is ${water.addGlass(learningDir, waterRequest.glasses)} glasses of water today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sleep log (web v104).
    const sleepRequest = sleep.parseSleepRequest(latestRequest);
    if (sleepRequest) {
      let answer;
      if (sleepRequest.action === 'log') {
        const days = sleep.logSleep(learningDir, sleepRequest.hours);
        const avg = sleep.weekAverage(days);
        answer = `Logged ${sleepRequest.hours} hours of sleep.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)} hours.` : '');
      } else {
        const days = sleep.loadSleep(learningDir);
        const avg = sleep.weekAverage(days);
        answer = avg
          ? `Your 7-day sleep average is ${avg.toFixed(1)} hours.`
          : 'No sleep logged yet. Try "slept 7.5 hours".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mood log (web v108).
    const moodRequest = mood.parseMoodRequest(latestRequest);
    if (moodRequest) {
      let answer;
      if (moodRequest.action === 'log') {
        const days = mood.logMood(learningDir, moodRequest.score);
        const avg = mood.weekAverage(days);
        answer = `Mood logged: ${moodRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mood.weekAverage(mood.loadMood(learningDir));
        answer = avg
          ? `Your 7-day mood average is ${avg.toFixed(1)}/10.`
          : 'No mood logged yet. Try "mood 7/10" or "feeling good".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Workout log (web v110).
    const workoutRequest = workout.parseWorkoutRequest(latestRequest);
    if (workoutRequest) {
      let answer;
      if (workoutRequest.action === 'log') {
        const list = workout.logWorkout(
          learningDir, workoutRequest.exercise, workoutRequest.reps);
        answer = `Logged ${workoutRequest.reps} ${workoutRequest.exercise}. ` +
          `This week: ${workout.weekSummary(list)}.`;
      } else {
        const summary = workout.weekSummary(workout.loadWorkouts(learningDir));
        answer = summary
          ? `Workouts this week: ${summary}.`
          : 'No workouts logged this week. Try "did 20 push-ups".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Journal (web v112). Private: never persisted to chats.
    const journalRequest = journal.parseJournalRequest(latestRequest);
    if (journalRequest) {
      job.noPersist = true;
      const answer = journalRequest.action === 'add'
        ? (journal.addEntry(learningDir, journalRequest.text),
          'Journal entry saved on this computer.')
        : journal.formatRecent(journal.loadJournal(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weight log (web v115).
    const weightRequest = weight.parseWeightRequest(latestRequest);
    if (weightRequest) {
      let answer;
      if (weightRequest.action === 'log') {
        const days = weight.logWeight(learningDir, weightRequest.kg);
        const t = weight.trend(days);
        answer = `Weight logged: ${weightRequest.kg} kg.` +
          (t ? ` Change since first entry: ${t.change > 0 ? '+' : ''}${t.change} kg.` : '');
      } else {
        const t = weight.trend(weight.loadWeight(learningDir));
        answer = t
          ? `Latest ${t.last} kg; change since first entry ${t.change > 0 ? '+' : ''}${t.change} kg over ${t.entries} entries.`
          : 'No weight logged yet. Try "weight 72.5 kg".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Savings goal (web v116).
    const savingsRequest = savings.parseSavingsRequest(latestRequest);
    if (savingsRequest) {
      let answer;
      if (savingsRequest.action === 'goal') {
        const existing = savings.loadSavings(learningDir);
        const next = {
          name: savingsRequest.name, goal: savingsRequest.goal,
          saved: existing ? existing.saved : 0
        };
        savings.saveSavings(learningDir, next);
        answer = `Savings goal set. ${savings.formatSavings(next)}`;
      } else if (savingsRequest.action === 'budget') {
        savings.saveBudget(learningDir, savingsRequest.monthly);
        const prefix = new Date().toISOString().slice(0, 7);
        const spent = expenses.loadExpenses(learningDir)
          .filter((e) => e.date.startsWith(prefix) && e.amount > 0)
          .reduce((sum, e) => sum + e.amount, 0);
        answer = `Monthly budget set: $${savingsRequest.monthly.toFixed(2)}. ` +
          `Spent so far this month: $${spent.toFixed(2)}` +
          (spent > savingsRequest.monthly ? ' — over budget.' : '.');
      } else if (savingsRequest.action === 'add') {
        const existing = savings.loadSavings(learningDir);
        if (!existing) {
          answer = savings.formatSavings(null);
        } else {
          existing.saved = Math.round((existing.saved + savingsRequest.amount) * 100) / 100;
          savings.saveSavings(learningDir, existing);
          answer = savings.formatSavings(existing);
        }
      } else {
        answer = savings.formatSavings(savings.loadSavings(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Steps log (web v118).
    const stepsRequest = steps.parseStepsRequest(latestRequest);
    if (stepsRequest) {
      const answer = stepsRequest.action === 'status'
        ? `You have logged ${(steps.loadSteps(learningDir)[steps.todayKey()] || 0).toLocaleString('en-AU')} steps today.`
        : `Logged. That is ${steps.addSteps(learningDir, stepsRequest.steps).toLocaleString('en-AU')} steps today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reading progress (web v119).
    const readingRequest = reading.parseReadingRequest(latestRequest);
    if (readingRequest) {
      let answer;
      if (readingRequest.action === 'add') {
        const today = reading.addPages(learningDir, readingRequest.pages);
        const week = reading.weekTotal(reading.loadReading(learningDir));
        answer = `Logged ${readingRequest.pages} pages. Today: ${today}; this week: ${week}.`;
      } else {
        const week = reading.weekTotal(reading.loadReading(learningDir));
        answer = week
          ? `You have read ${week} pages this week.`
          : 'No pages logged this week. Try "read 30 pages".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Plant care (web v121).
    const plantRequest = plants.parsePlantRequest(latestRequest);
    if (plantRequest) {
      const answer = plantRequest.action === 'status'
        ? plants.formatPlants(plants.loadPlants(learningDir))
        : (plants.waterPlant(learningDir, plantRequest.name, plantRequest.everyDays),
          `Watered: ${plantRequest.name}. I will flag it in your briefing when due.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Subscriptions (web v122).
    const subsRequest = subs.parseSubsRequest(latestRequest);
    if (subsRequest) {
      let answer;
      if (subsRequest.action === 'add') {
        answer = subs.formatSubs(subs.addSub(
          learningDir, subsRequest.name, subsRequest.monthly));
      } else if (subsRequest.action === 'remove') {
        const list = subs.loadSubs(learningDir);
        const kept = list.filter(
          (x) => x.name.toLowerCase() !== subsRequest.name.toLowerCase());
        subs.saveSubs(learningDir, kept);
        answer = kept.length < list.length
          ? `Removed subscription: ${subsRequest.name}.\n${subs.formatSubs(kept)}`
          : `No subscription named "${subsRequest.name}".`;
      } else {
        answer = subs.formatSubs(subs.loadSubs(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fuel log (web v125).
    const fuelRequest = fuel.parseFuelRequest(latestRequest);
    if (fuelRequest) {
      let answer;
      if (fuelRequest.action === 'add') {
        const entries = fuel.addFuel(
          learningDir, fuelRequest.cost, fuelRequest.litres);
        const month = fuel.monthSummary(entries);
        answer = `Fuel logged: $${fuelRequest.cost.toFixed(2)} for ${fuelRequest.litres} litres ` +
          `($${(fuelRequest.cost / fuelRequest.litres).toFixed(2)}/L). ` +
          `This month: $${month.cost.toFixed(2)} across ${month.fills} fill${month.fills === 1 ? '' : 's'}.`;
      } else {
        const month = fuel.monthSummary(fuel.loadFuel(learningDir));
        answer = month
          ? `Fuel this month: $${month.cost.toFixed(2)} for ${month.litres} litres across ${month.fills} fills.`
          : 'No fuel logged this month. Try "fuel $60 for 40 litres".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Warranty tracker (web v127).
    const warrantyRequest = warranty.parseWarrantyRequest(latestRequest);
    if (warrantyRequest) {
      const answer = warrantyRequest.action === 'add'
        ? warranty.formatWarranties(warranty.addWarranty(
            learningDir, warrantyRequest.item, warrantyRequest.expires))
        : warranty.formatWarranties(warranty.loadWarranties(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Pet care (web v130).
    const petRequest = pets.parsePetRequest(latestRequest);
    if (petRequest) {
      const answer = petRequest.action === 'status'
        ? pets.formatPets(pets.loadPets(learningDir))
        : (pets.logPet(learningDir, petRequest.pet, petRequest.verb),
          `Logged: ${petRequest.verb} ${petRequest.pet}.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Maintenance (web v131).
    const maintenanceRequest = maintenance.parseMaintenanceRequest(latestRequest);
    if (maintenanceRequest) {
      const answer = maintenanceRequest.action === 'status'
        ? maintenance.formatMaintenance(maintenance.loadMaintenance(learningDir))
        : (maintenance.doneTask(learningDir, maintenanceRequest.name,
            maintenanceRequest.everyDays),
          `Done: ${maintenanceRequest.name}. I will flag it when due again.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Medication log (web v132).
    const medRequest = meds.parseMedRequest(latestRequest);
    if (medRequest) {
      const answer = medRequest.action === 'status'
        ? meds.formatMeds(meds.loadMeds(learningDir))
        : (meds.logMed(learningDir, medRequest.name),
          `Logged: took ${medRequest.name}.`);
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Debts (web v164).
    const debtRequest = debts.parseDebtRequest(latestRequest);
    if (debtRequest) {
      let answer;
      if (debtRequest.action === 'add') {
        answer = debts.formatDebts(debts.addDebt(
          learningDir, debtRequest.who, debtRequest.amount));
      } else if (debtRequest.action === 'settle') {
        const list = debts.loadDebts(learningDir);
        let settled = 0;
        for (const d of list) {
          if (!d.settled && d.who.toLowerCase() === debtRequest.who.toLowerCase()) {
            d.settled = true;
            settled += 1;
          }
        }
        debts.saveDebts(learningDir, list);
        answer = settled
          ? `Settled with ${debtRequest.who}.\n${debts.formatDebts(list)}`
          : `No open debt with ${debtRequest.who}.`;
      } else {
        answer = debts.formatDebts(debts.loadDebts(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Lent items (web v165).
    const lentRequest = lent.parseLentRequest(latestRequest);
    if (lentRequest) {
      let answer;
      if (lentRequest.action === 'add') {
        answer = lent.formatLent(lent.addLent(
          learningDir, lentRequest.item, lentRequest.who));
      } else if (lentRequest.action === 'return') {
        const items = lent.loadLent(learningDir);
        let returned = 0;
        for (const i of items) {
          if (!i.returned &&
              i.who.toLowerCase() === lentRequest.who.toLowerCase() &&
              i.item.toLowerCase().includes(lentRequest.item.toLowerCase())) {
            i.returned = true;
            returned += 1;
          }
        }
        lent.saveLent(learningDir, items);
        answer = returned
          ? `Returned.\n${lent.formatLent(items)}`
          : 'No matching lent item found.';
      } else {
        answer = lent.formatLent(lent.loadLent(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Vehicle log (web v167).
    const vehicleRequest = vehicle.parseVehicleRequest(latestRequest);
    if (vehicleRequest) {
      const answer = vehicleRequest.action === 'add'
        ? vehicle.formatVehicle(vehicle.addReading(learningDir, vehicleRequest.km))
        : vehicle.formatVehicle(vehicle.loadVehicle(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Home inventory (web v168).
    const inventoryRequest = inventory.parseInventoryRequest(latestRequest);
    if (inventoryRequest) {
      const answer = inventoryRequest.action === 'add'
        ? inventory.formatInventory(inventory.addItem(
            learningDir, inventoryRequest.name, inventoryRequest.value))
        : inventory.formatInventory(inventory.loadInventory(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Bills (web v174).
    const billRequest = bills.parseBillRequest(latestRequest);
    if (billRequest) {
      let answer;
      if (billRequest.action === 'add') {
        answer = bills.formatBills(bills.addBill(
          learningDir, billRequest.name, billRequest.amount, billRequest.due));
      } else if (billRequest.action === 'pay') {
        const list = bills.loadBills(learningDir);
        let paid = 0;
        for (const b of list) {
          if (!b.paid && b.name.toLowerCase().includes(billRequest.name.toLowerCase())) {
            b.paid = true;
            paid += 1;
          }
        }
        bills.saveBills(learningDir, list);
        answer = paid
          ? `Paid.\n${bills.formatBills(list)}`
          : `No unpaid bill matching "${billRequest.name}".`;
      } else {
        answer = bills.formatBills(bills.loadBills(learningDir));
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Appointments (web v177).
    const appointmentRequest = appointments.parseAppointmentRequest(latestRequest);
    if (appointmentRequest) {
      const answer = appointmentRequest.action === 'add'
        ? appointments.formatAppointments(appointments.addAppointment(
            learningDir, appointmentRequest.name, appointmentRequest.date,
            appointmentRequest.time))
        : appointments.formatAppointments(
            appointments.loadAppointments(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Focus minutes log (web v190).
    const focusLogRequest = focusLog.parseFocusLogRequest(latestRequest);
    if (focusLogRequest) {
      let answer;
      if (focusLogRequest.action === 'add') {
        const today = focusLog.addMinutes(learningDir, focusLogRequest.minutes);
        const week = focusLog.weekTotal(focusLog.loadFocus(learningDir));
        answer = `Focus logged. Today: ${today} minutes; this week: ${week} minutes.`;
      } else {
        const week = focusLog.weekTotal(focusLog.loadFocus(learningDir));
        answer = week
          ? `Focus time this week: ${week} minutes.`
          : 'No focus time logged this week. Try "focused 25 minutes".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Screen time log (web v191).
    const screenRequest = screen.parseScreenRequest(latestRequest);
    if (screenRequest) {
      let answer;
      if (screenRequest.action === 'add') {
        const today = screen.addMinutes(learningDir, screenRequest.minutes);
        const week = screen.weekTotal(screen.loadScreen(learningDir));
        answer = `Screen time logged. Today: ${today} minutes; this week: ${week} minutes.`;
      } else {
        const week = screen.weekTotal(screen.loadScreen(learningDir));
        answer = week
          ? `Screen time this week: ${week} minutes.`
          : 'No screen time logged this week. Try "screen time 120 minutes".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Coffee log (web v193).
    const coffeeRequest = coffee.parseCoffeeRequest(latestRequest);
    if (coffeeRequest) {
      const answer = coffeeRequest.action === 'status'
        ? `You have had ${coffee.loadCoffee(learningDir)[coffee.todayKey()] || 0} cups of coffee today.`
        : `Logged. That is ${coffee.addCup(learningDir, coffeeRequest.cups)} cups of coffee today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Alcohol log (web v194).
    const drinkRequest = drinks.parseDrinkRequest(latestRequest);
    if (drinkRequest) {
      const answer = drinkRequest.action === 'status'
        ? `You have logged ${drinks.loadDrinks(learningDir)[drinks.todayKey()] || 0} drinks today.`
        : `Logged. That is ${drinks.addDrink(learningDir, drinkRequest.drinks)} drinks today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fruit and veg log (web v196).
    const serveRequest = serves.parseServeRequest(latestRequest);
    if (serveRequest) {
      const answer = serveRequest.action === 'status'
        ? `You have logged ${serves.loadServes(learningDir)[serves.todayKey()] || 0} serves of fruit/veg today.`
        : `Logged. That is ${serves.addServe(learningDir, serveRequest.serves)} serves today.`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Energy log (web v198).
    const energyRequest = energy.parseEnergyRequest(latestRequest);
    if (energyRequest) {
      let answer;
      if (energyRequest.action === 'log') {
        const days = energy.logEnergy(learningDir, energyRequest.score);
        const avg = energy.weekAverage(days);
        answer = `Energy logged: ${energyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = energy.weekAverage(energy.loadEnergy(learningDir));
        answer = avg
          ? `Your 7-day energy average is ${avg.toFixed(1)}/10.`
          : 'No energy logged yet. Try "energy 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Stress log (web v200).
    const stressRequest = stress.parseStressRequest(latestRequest);
    if (stressRequest) {
      let answer;
      if (stressRequest.action === 'log') {
        const days = stress.logStress(learningDir, stressRequest.score);
        const avg = stress.weekAverage(days);
        answer = `Stress logged: ${stressRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = stress.weekAverage(stress.loadStress(learningDir));
        answer = avg
          ? `Your 7-day stress average is ${avg.toFixed(1)}/10.`
          : 'No stress logged yet. Try "stress 5/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Pain log (web v202). Personal record only, not medical advice.
    const painRequest = pain.parsePainRequest(latestRequest);
    if (painRequest) {
      let answer;
      if (painRequest.action === 'log') {
        const days = pain.logPain(learningDir, painRequest.score);
        const avg = pain.weekAverage(days);
        answer = `Pain logged: ${painRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '') +
          ' (Personal record only — not medical advice.)';
      } else {
        const avg = pain.weekAverage(pain.loadPain(learningDir));
        answer = avg
          ? `Your 7-day pain average is ${avg.toFixed(1)}/10.`
          : 'No pain logged yet. Try "pain 3/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Productivity log (web v204).
    const productivityRequest =
      productivity.parseProductivityRequest(latestRequest);
    if (productivityRequest) {
      let answer;
      if (productivityRequest.action === 'log') {
        const days = productivity.logProductivity(
          learningDir, productivityRequest.score);
        const avg = productivity.weekAverage(days);
        answer = `Productivity logged: ${productivityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = productivity.weekAverage(
          productivity.loadProductivity(learningDir));
        answer = avg
          ? `Your 7-day productivity average is ${avg.toFixed(1)}/10.`
          : 'No productivity logged yet. Try "productivity 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Confidence log (web v205).
    const confidenceRequest = confidence.parseConfidenceRequest(latestRequest);
    if (confidenceRequest) {
      let answer;
      if (confidenceRequest.action === 'log') {
        const days = confidence.logConfidence(
          learningDir, confidenceRequest.score);
        const avg = confidence.weekAverage(days);
        answer = `Confidence logged: ${confidenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = confidence.weekAverage(
          confidence.loadConfidence(learningDir));
        answer = avg
          ? `Your 7-day confidence average is ${avg.toFixed(1)}/10.`
          : 'No confidence logged yet. Try "confidence 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Motivation log (web v207).
    const motivationRequest = motivation.parseMotivationRequest(latestRequest);
    if (motivationRequest) {
      let answer;
      if (motivationRequest.action === 'log') {
        const days = motivation.logMotivation(
          learningDir, motivationRequest.score);
        const avg = motivation.weekAverage(days);
        answer = `Motivation logged: ${motivationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = motivation.weekAverage(
          motivation.loadMotivation(learningDir));
        answer = avg
          ? `Your 7-day motivation average is ${avg.toFixed(1)}/10.`
          : 'No motivation logged yet. Try "motivation 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Calm log (web v208).
    const calmRequest = calm.parseCalmRequest(latestRequest);
    if (calmRequest) {
      let answer;
      if (calmRequest.action === 'log') {
        const days = calm.logCalm(learningDir, calmRequest.score);
        const avg = calm.weekAverage(days);
        answer = `Calm logged: ${calmRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = calm.weekAverage(calm.loadCalm(learningDir));
        answer = avg
          ? `Your 7-day calm average is ${avg.toFixed(1)}/10.`
          : 'No calm logged yet. Try "calm 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Happiness log (web v210).
    const happinessRequest = happiness.parseHappinessRequest(latestRequest);
    if (happinessRequest) {
      let answer;
      if (happinessRequest.action === 'log') {
        const days = happiness.logHappiness(
          learningDir, happinessRequest.score);
        const avg = happiness.weekAverage(days);
        answer = `Happiness logged: ${happinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = happiness.weekAverage(
          happiness.loadHappiness(learningDir));
        answer = avg
          ? `Your 7-day happiness average is ${avg.toFixed(1)}/10.`
          : 'No happiness logged yet. Try "happiness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Gratitude score log (web v212).
    const gratitudeScoreRequest =
      gratitudeScore.parseGratitudeScoreRequest(latestRequest);
    if (gratitudeScoreRequest) {
      let answer;
      if (gratitudeScoreRequest.action === 'log') {
        const days = gratitudeScore.logGratitudeScore(
          learningDir, gratitudeScoreRequest.score);
        const avg = gratitudeScore.weekAverage(days);
        answer = `Gratitude score logged: ${gratitudeScoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = gratitudeScore.weekAverage(
          gratitudeScore.loadGratitudeScore(learningDir));
        answer = avg
          ? `Your 7-day gratitude score average is ${avg.toFixed(1)}/10.`
          : 'No gratitude score logged yet. Try "gratitude score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Social log (web v213).
    const socialRequest = social.parseSocialRequest(latestRequest);
    if (socialRequest) {
      let answer;
      if (socialRequest.action === 'log') {
        const days = social.logSocial(learningDir, socialRequest.score);
        const avg = social.weekAverage(days);
        answer = `Social logged: ${socialRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = social.weekAverage(social.loadSocial(learningDir));
        answer = avg
          ? `Your 7-day social average is ${avg.toFixed(1)}/10.`
          : 'No social logged yet. Try "social 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Focus score log (web v215).
    const focusScoreRequest = focusScore.parseFocusScoreRequest(latestRequest);
    if (focusScoreRequest) {
      let answer;
      if (focusScoreRequest.action === 'log') {
        const days = focusScore.logFocusScore(
          learningDir, focusScoreRequest.score);
        const avg = focusScore.weekAverage(days);
        answer = `Focus score logged: ${focusScoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = focusScore.weekAverage(
          focusScore.loadFocusScore(learningDir));
        answer = avg
          ? `Your 7-day focus score average is ${avg.toFixed(1)}/10.`
          : 'No focus score logged yet. Try "focus score 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sleep quality log (web v216).
    const sleepQualityRequest =
      sleepQuality.parseSleepQualityRequest(latestRequest);
    if (sleepQualityRequest) {
      let answer;
      if (sleepQualityRequest.action === 'log') {
        const days = sleepQuality.logSleepQuality(
          learningDir, sleepQualityRequest.score);
        const avg = sleepQuality.weekAverage(days);
        answer = `Sleep quality logged: ${sleepQualityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sleepQuality.weekAverage(
          sleepQuality.loadSleepQuality(learningDir));
        answer = avg
          ? `Your 7-day sleep quality average is ${avg.toFixed(1)}/10.`
          : 'No sleep quality logged yet. Try "sleep quality 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Appetite log (web v218).
    const appetiteRequest = appetite.parseAppetiteRequest(latestRequest);
    if (appetiteRequest) {
      let answer;
      if (appetiteRequest.action === 'log') {
        const days = appetite.logAppetite(learningDir, appetiteRequest.score);
        const avg = appetite.weekAverage(days);
        answer = `Appetite logged: ${appetiteRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = appetite.weekAverage(appetite.loadAppetite(learningDir));
        answer = avg
          ? `Your 7-day appetite average is ${avg.toFixed(1)}/10.`
          : 'No appetite logged yet. Try "appetite 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Creativity log (web v219).
    const creativityRequest = creativity.parseCreativityRequest(latestRequest);
    if (creativityRequest) {
      let answer;
      if (creativityRequest.action === 'log') {
        const days = creativity.logCreativity(
          learningDir, creativityRequest.score);
        const avg = creativity.weekAverage(days);
        answer = `Creativity logged: ${creativityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = creativity.weekAverage(
          creativity.loadCreativity(learningDir));
        answer = avg
          ? `Your 7-day creativity average is ${avg.toFixed(1)}/10.`
          : 'No creativity logged yet. Try "creativity 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Patience log (web v221).
    const patienceRequest = patience.parsePatienceRequest(latestRequest);
    if (patienceRequest) {
      let answer;
      if (patienceRequest.action === 'log') {
        const days = patience.logPatience(learningDir, patienceRequest.score);
        const avg = patience.weekAverage(days);
        answer = `Patience logged: ${patienceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = patience.weekAverage(patience.loadPatience(learningDir));
        answer = avg
          ? `Your 7-day patience average is ${avg.toFixed(1)}/10.`
          : 'No patience logged yet. Try "patience 7/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Kindness log (web v222).
    const kindnessRequest = kindness.parseKindnessRequest(latestRequest);
    if (kindnessRequest) {
      let answer;
      if (kindnessRequest.action === 'log') {
        const days = kindness.logKindness(learningDir, kindnessRequest.score);
        const avg = kindness.weekAverage(days);
        answer = `Kindness logged: ${kindnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = kindness.weekAverage(kindness.loadKindness(learningDir));
        answer = avg
          ? `Your 7-day kindness average is ${avg.toFixed(1)}/10.`
          : 'No kindness logged yet. Try "kindness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Courage log (web v224).
    const courageRequest = courage.parseCourageRequest(latestRequest);
    if (courageRequest) {
      let answer;
      if (courageRequest.action === 'log') {
        const days = courage.logCourage(learningDir, courageRequest.score);
        const avg = courage.weekAverage(days);
        answer = `Courage logged: ${courageRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = courage.weekAverage(courage.loadCourage(learningDir));
        answer = avg
          ? `Your 7-day courage average is ${avg.toFixed(1)}/10.`
          : 'No courage logged yet. Try "courage 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Honesty log (web v225).
    const honestyRequest = honesty.parseHonestyRequest(latestRequest);
    if (honestyRequest) {
      let answer;
      if (honestyRequest.action === 'log') {
        const days = honesty.logHonesty(learningDir, honestyRequest.score);
        const avg = honesty.weekAverage(days);
        answer = `Honesty logged: ${honestyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = honesty.weekAverage(honesty.loadHonesty(learningDir));
        answer = avg
          ? `Your 7-day honesty average is ${avg.toFixed(1)}/10.`
          : 'No honesty logged yet. Try "honesty 10/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Discipline log (web v227).
    const disciplineRequest = discipline.parseDisciplineRequest(latestRequest);
    if (disciplineRequest) {
      let answer;
      if (disciplineRequest.action === 'log') {
        const days = discipline.logDiscipline(
          learningDir, disciplineRequest.score);
        const avg = discipline.weekAverage(days);
        answer = `Discipline logged: ${disciplineRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = discipline.weekAverage(
          discipline.loadDiscipline(learningDir));
        answer = avg
          ? `Your 7-day discipline average is ${avg.toFixed(1)}/10.`
          : 'No discipline logged yet. Try "discipline 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Resilience log (web v229).
    const resilienceRequest = resilience.parseResilienceRequest(latestRequest);
    if (resilienceRequest) {
      let answer;
      if (resilienceRequest.action === 'log') {
        const days = resilience.logResilience(
          learningDir, resilienceRequest.score);
        const avg = resilience.weekAverage(days);
        answer = `Resilience logged: ${resilienceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = resilience.weekAverage(
          resilience.loadResilience(learningDir));
        answer = avg
          ? `Your 7-day resilience average is ${avg.toFixed(1)}/10.`
          : 'No resilience logged yet. Try "resilience 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Optimism log (web v230).
    const optimismRequest = optimism.parseOptimismRequest(latestRequest);
    if (optimismRequest) {
      let answer;
      if (optimismRequest.action === 'log') {
        const days = optimism.logOptimism(learningDir, optimismRequest.score);
        const avg = optimism.weekAverage(days);
        answer = `Optimism logged: ${optimismRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = optimism.weekAverage(optimism.loadOptimism(learningDir));
        answer = avg
          ? `Your 7-day optimism average is ${avg.toFixed(1)}/10.`
          : 'No optimism logged yet. Try "optimism 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Balance log (web v232).
    const balanceRequest = balance.parseBalanceRequest(latestRequest);
    if (balanceRequest) {
      let answer;
      if (balanceRequest.action === 'log') {
        const days = balance.logBalance(learningDir, balanceRequest.score);
        const avg = balance.weekAverage(days);
        answer = `Balance logged: ${balanceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = balance.weekAverage(balance.loadBalance(learningDir));
        answer = avg
          ? `Your 7-day balance average is ${avg.toFixed(1)}/10.`
          : 'No balance logged yet. Try "balance 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Clarity log (web v233).
    const clarityRequest = clarity.parseClarityRequest(latestRequest);
    if (clarityRequest) {
      let answer;
      if (clarityRequest.action === 'log') {
        const days = clarity.logClarity(learningDir, clarityRequest.score);
        const avg = clarity.weekAverage(days);
        answer = `Clarity logged: ${clarityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = clarity.weekAverage(clarity.loadClarity(learningDir));
        answer = avg
          ? `Your 7-day clarity average is ${avg.toFixed(1)}/10.`
          : 'No clarity logged yet. Try "clarity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Purpose log (web v235).
    const purposeRequest = purpose.parsePurposeRequest(latestRequest);
    if (purposeRequest) {
      let answer;
      if (purposeRequest.action === 'log') {
        const days = purpose.logPurpose(learningDir, purposeRequest.score);
        const avg = purpose.weekAverage(days);
        answer = `Purpose logged: ${purposeRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = purpose.weekAverage(purpose.loadPurpose(learningDir));
        answer = avg
          ? `Your 7-day purpose average is ${avg.toFixed(1)}/10.`
          : 'No purpose logged yet. Try "purpose 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Connection log (web v236).
    const connectionRequest = connection.parseConnectionRequest(latestRequest);
    if (connectionRequest) {
      let answer;
      if (connectionRequest.action === 'log') {
        const days = connection.logConnection(
          learningDir, connectionRequest.score);
        const avg = connection.weekAverage(days);
        answer = `Connection logged: ${connectionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = connection.weekAverage(
          connection.loadConnection(learningDir));
        answer = avg
          ? `Your 7-day connection average is ${avg.toFixed(1)}/10.`
          : 'No connection logged yet. Try "connection 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Presence log (web v238).
    const presenceRequest = presence.parsePresenceRequest(latestRequest);
    if (presenceRequest) {
      let answer;
      if (presenceRequest.action === 'log') {
        const days = presence.logPresence(learningDir, presenceRequest.score);
        const avg = presence.weekAverage(days);
        answer = `Presence logged: ${presenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = presence.weekAverage(presence.loadPresence(learningDir));
        answer = avg
          ? `Your 7-day presence average is ${avg.toFixed(1)}/10.`
          : 'No presence logged yet. Try "presence 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Acceptance log (web v239).
    const acceptanceRequest = acceptance.parseAcceptanceRequest(latestRequest);
    if (acceptanceRequest) {
      let answer;
      if (acceptanceRequest.action === 'log') {
        const days = acceptance.logAcceptance(
          learningDir, acceptanceRequest.score);
        const avg = acceptance.weekAverage(days);
        answer = `Acceptance logged: ${acceptanceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = acceptance.weekAverage(
          acceptance.loadAcceptance(learningDir));
        answer = avg
          ? `Your 7-day acceptance average is ${avg.toFixed(1)}/10.`
          : 'No acceptance logged yet. Try "acceptance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Forgiveness log (web v241).
    const forgivenessRequest =
      forgiveness.parseForgivenessRequest(latestRequest);
    if (forgivenessRequest) {
      let answer;
      if (forgivenessRequest.action === 'log') {
        const days = forgiveness.logForgiveness(
          learningDir, forgivenessRequest.score);
        const avg = forgiveness.weekAverage(days);
        answer = `Forgiveness logged: ${forgivenessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = forgiveness.weekAverage(
          forgiveness.loadForgiveness(learningDir));
        answer = avg
          ? `Your 7-day forgiveness average is ${avg.toFixed(1)}/10.`
          : 'No forgiveness logged yet. Try "forgiveness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Compassion log (web v242).
    const compassionRequest = compassion.parseCompassionRequest(latestRequest);
    if (compassionRequest) {
      let answer;
      if (compassionRequest.action === 'log') {
        const days = compassion.logCompassion(
          learningDir, compassionRequest.score);
        const avg = compassion.weekAverage(days);
        answer = `Compassion logged: ${compassionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = compassion.weekAverage(
          compassion.loadCompassion(learningDir));
        answer = avg
          ? `Your 7-day compassion average is ${avg.toFixed(1)}/10.`
          : 'No compassion logged yet. Try "compassion 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Joy log (web v244).
    const joyRequest = joy.parseJoyRequest(latestRequest);
    if (joyRequest) {
      let answer;
      if (joyRequest.action === 'log') {
        const days = joy.logJoy(learningDir, joyRequest.score);
        const avg = joy.weekAverage(days);
        answer = `Joy logged: ${joyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = joy.weekAverage(joy.loadJoy(learningDir));
        answer = avg
          ? `Your 7-day joy average is ${avg.toFixed(1)}/10.`
          : 'No joy logged yet. Try "joy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Peace log (web v245).
    const peaceRequest = peace.parsePeaceRequest(latestRequest);
    if (peaceRequest) {
      let answer;
      if (peaceRequest.action === 'log') {
        const days = peace.logPeace(learningDir, peaceRequest.score);
        const avg = peace.weekAverage(days);
        answer = `Peace logged: ${peaceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = peace.weekAverage(peace.loadPeace(learningDir));
        answer = avg
          ? `Your 7-day peace average is ${avg.toFixed(1)}/10.`
          : 'No peace logged yet. Try "peace 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Love log (web v247).
    const loveRequest = love.parseLoveRequest(latestRequest);
    if (loveRequest) {
      let answer;
      if (loveRequest.action === 'log') {
        const days = love.logLove(learningDir, loveRequest.score);
        const avg = love.weekAverage(days);
        answer = `Love logged: ${loveRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = love.weekAverage(love.loadLove(learningDir));
        answer = avg
          ? `Your 7-day love average is ${avg.toFixed(1)}/10.`
          : 'No love logged yet. Try "love 10/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Hope log (web v248).
    const hopeRequest = hope.parseHopeRequest(latestRequest);
    if (hopeRequest) {
      let answer;
      if (hopeRequest.action === 'log') {
        const days = hope.logHope(learningDir, hopeRequest.score);
        const avg = hope.weekAverage(days);
        answer = `Hope logged: ${hopeRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = hope.weekAverage(hope.loadHope(learningDir));
        answer = avg
          ? `Your 7-day hope average is ${avg.toFixed(1)}/10.`
          : 'No hope logged yet. Try "hope 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Faith log (web v250).
    const faithRequest = faith.parseFaithRequest(latestRequest);
    if (faithRequest) {
      let answer;
      if (faithRequest.action === 'log') {
        const days = faith.logFaith(learningDir, faithRequest.score);
        const avg = faith.weekAverage(days);
        answer = `Faith logged: ${faithRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = faith.weekAverage(faith.loadFaith(learningDir));
        answer = avg
          ? `Your 7-day faith average is ${avg.toFixed(1)}/10.`
          : 'No faith logged yet. Try "faith 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Trust log (web v251).
    const trustRequest = trust.parseTrustRequest(latestRequest);
    if (trustRequest) {
      let answer;
      if (trustRequest.action === 'log') {
        const days = trust.logTrust(learningDir, trustRequest.score);
        const avg = trust.weekAverage(days);
        answer = `Trust logged: ${trustRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = trust.weekAverage(trust.loadTrust(learningDir));
        answer = avg
          ? `Your 7-day trust average is ${avg.toFixed(1)}/10.`
          : 'No trust logged yet. Try "trust 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Humility log (web v253).
    const humilityRequest = humility.parseHumilityRequest(latestRequest);
    if (humilityRequest) {
      let answer;
      if (humilityRequest.action === 'log') {
        const days = humility.logHumility(learningDir, humilityRequest.score);
        const avg = humility.weekAverage(days);
        answer = `Humility logged: ${humilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = humility.weekAverage(humility.loadHumility(learningDir));
        answer = avg
          ? `Your 7-day humility average is ${avg.toFixed(1)}/10.`
          : 'No humility logged yet. Try "humility 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Generosity log (web v254).
    const generosityRequest =
      generosity.parseGenerosityRequest(latestRequest);
    if (generosityRequest) {
      let answer;
      if (generosityRequest.action === 'log') {
        const days = generosity.logGenerosity(
          learningDir, generosityRequest.score);
        const avg = generosity.weekAverage(days);
        answer = `Generosity logged: ${generosityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = generosity.weekAverage(
          generosity.loadGenerosity(learningDir));
        answer = avg
          ? `Your 7-day generosity average is ${avg.toFixed(1)}/10.`
          : 'No generosity logged yet. Try "generosity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wisdom log (web v256).
    const wisdomRequest = wisdom.parseWisdomRequest(latestRequest);
    if (wisdomRequest) {
      let answer;
      if (wisdomRequest.action === 'log') {
        const days = wisdom.logWisdom(learningDir, wisdomRequest.score);
        const avg = wisdom.weekAverage(days);
        answer = `Wisdom logged: ${wisdomRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wisdom.weekAverage(wisdom.loadWisdom(learningDir));
        answer = avg
          ? `Your 7-day wisdom average is ${avg.toFixed(1)}/10.`
          : 'No wisdom logged yet. Try "wisdom 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Curiosity log (web v257).
    const curiosityRequest = curiosity.parseCuriosityRequest(latestRequest);
    if (curiosityRequest) {
      let answer;
      if (curiosityRequest.action === 'log') {
        const days = curiosity.logCuriosity(
          learningDir, curiosityRequest.score);
        const avg = curiosity.weekAverage(days);
        answer = `Curiosity logged: ${curiosityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = curiosity.weekAverage(
          curiosity.loadCuriosity(learningDir));
        answer = avg
          ? `Your 7-day curiosity average is ${avg.toFixed(1)}/10.`
          : 'No curiosity logged yet. Try "curiosity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wonder log (web v259).
    const wonderRequest = wonder.parseWonderRequest(latestRequest);
    if (wonderRequest) {
      let answer;
      if (wonderRequest.action === 'log') {
        const days = wonder.logWonder(learningDir, wonderRequest.score);
        const avg = wonder.weekAverage(days);
        answer = `Wonder logged: ${wonderRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wonder.weekAverage(wonder.loadWonder(learningDir));
        answer = avg
          ? `Your 7-day wonder average is ${avg.toFixed(1)}/10.`
          : 'No wonder logged yet. Try "wonder 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Awe log (web v260).
    const aweRequest = awe.parseAweRequest(latestRequest);
    if (aweRequest) {
      let answer;
      if (aweRequest.action === 'log') {
        const days = awe.logAwe(learningDir, aweRequest.score);
        const avg = awe.weekAverage(days);
        answer = `Awe logged: ${aweRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = awe.weekAverage(awe.loadAwe(learningDir));
        answer = avg
          ? `Your 7-day awe average is ${avg.toFixed(1)}/10.`
          : 'No awe logged yet. Try "awe 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Flow log (web v262).
    const flowRequest = flow.parseFlowRequest(latestRequest);
    if (flowRequest) {
      let answer;
      if (flowRequest.action === 'log') {
        const days = flow.logFlow(learningDir, flowRequest.score);
        const avg = flow.weekAverage(days);
        answer = `Flow logged: ${flowRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = flow.weekAverage(flow.loadFlow(learningDir));
        answer = avg
          ? `Your 7-day flow average is ${avg.toFixed(1)}/10.`
          : 'No flow logged yet. Try "flow 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mindfulness log (web v263).
    const mindfulnessRequest =
      mindfulness.parseMindfulnessRequest(latestRequest);
    if (mindfulnessRequest) {
      let answer;
      if (mindfulnessRequest.action === 'log') {
        const days = mindfulness.logMindfulness(
          learningDir, mindfulnessRequest.score);
        const avg = mindfulness.weekAverage(days);
        answer = `Mindfulness logged: ${mindfulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mindfulness.weekAverage(
          mindfulness.loadMindfulness(learningDir));
        answer = avg
          ? `Your 7-day mindfulness average is ${avg.toFixed(1)}/10.`
          : 'No mindfulness logged yet. Try "mindfulness 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Equanimity log (web v265).
    const equanimityRequest = equanimity.parseEquanimityRequest(latestRequest);
    if (equanimityRequest) {
      let answer;
      if (equanimityRequest.action === 'log') {
        const days = equanimity.logEquanimity(
          learningDir, equanimityRequest.score);
        const avg = equanimity.weekAverage(days);
        answer = `Equanimity logged: ${equanimityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = equanimity.weekAverage(
          equanimity.loadEquanimity(learningDir));
        answer = avg
          ? `Your 7-day equanimity average is ${avg.toFixed(1)}/10.`
          : 'No equanimity logged yet. Try "equanimity 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Serenity log (web v266).
    const serenityRequest = serenity.parseSerenityRequest(latestRequest);
    if (serenityRequest) {
      let answer;
      if (serenityRequest.action === 'log') {
        const days = serenity.logSerenity(learningDir, serenityRequest.score);
        const avg = serenity.weekAverage(days);
        answer = `Serenity logged: ${serenityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = serenity.weekAverage(serenity.loadSerenity(learningDir));
        answer = avg
          ? `Your 7-day serenity average is ${avg.toFixed(1)}/10.`
          : 'No serenity logged yet. Try "serenity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Tranquility log (web v268).
    const tranquilityRequest =
      tranquility.parseTranquilityRequest(latestRequest);
    if (tranquilityRequest) {
      let answer;
      if (tranquilityRequest.action === 'log') {
        const days = tranquility.logTranquility(
          learningDir, tranquilityRequest.score);
        const avg = tranquility.weekAverage(days);
        answer = `Tranquility logged: ${tranquilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = tranquility.weekAverage(
          tranquility.loadTranquility(learningDir));
        answer = avg
          ? `Your 7-day tranquility average is ${avg.toFixed(1)}/10.`
          : 'No tranquility logged yet. Try "tranquility 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Stillness log (web v269).
    const stillnessRequest = stillness.parseStillnessRequest(latestRequest);
    if (stillnessRequest) {
      let answer;
      if (stillnessRequest.action === 'log') {
        const days = stillness.logStillness(
          learningDir, stillnessRequest.score);
        const avg = stillness.weekAverage(days);
        answer = `Stillness logged: ${stillnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = stillness.weekAverage(
          stillness.loadStillness(learningDir));
        answer = avg
          ? `Your 7-day stillness average is ${avg.toFixed(1)}/10.`
          : 'No stillness logged yet. Try "stillness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Silence log (web v271).
    const silenceRequest = silence.parseSilenceRequest(latestRequest);
    if (silenceRequest) {
      let answer;
      if (silenceRequest.action === 'log') {
        const days = silence.logSilence(learningDir, silenceRequest.score);
        const avg = silence.weekAverage(days);
        answer = `Silence logged: ${silenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = silence.weekAverage(silence.loadSilence(learningDir));
        answer = avg
          ? `Your 7-day silence average is ${avg.toFixed(1)}/10.`
          : 'No silence logged yet. Try "silence 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Solitude log (web v272).
    const solitudeRequest = solitude.parseSolitudeRequest(latestRequest);
    if (solitudeRequest) {
      let answer;
      if (solitudeRequest.action === 'log') {
        const days = solitude.logSolitude(learningDir, solitudeRequest.score);
        const avg = solitude.weekAverage(days);
        answer = `Solitude logged: ${solitudeRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = solitude.weekAverage(solitude.loadSolitude(learningDir));
        answer = avg
          ? `Your 7-day solitude average is ${avg.toFixed(1)}/10.`
          : 'No solitude logged yet. Try "solitude 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nature log (web v274).
    const natureRequest = nature.parseNatureRequest(latestRequest);
    if (natureRequest) {
      let answer;
      if (natureRequest.action === 'log') {
        const days = nature.logNature(learningDir, natureRequest.score);
        const avg = nature.weekAverage(days);
        answer = `Nature logged: ${natureRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nature.weekAverage(nature.loadNature(learningDir));
        answer = avg
          ? `Your 7-day nature average is ${avg.toFixed(1)}/10.`
          : 'No nature logged yet. Try "nature 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sunlight log (web v275).
    const sunlightRequest = sunlight.parseSunlightRequest(latestRequest);
    if (sunlightRequest) {
      let answer;
      if (sunlightRequest.action === 'log') {
        const days = sunlight.logSunlight(learningDir, sunlightRequest.score);
        const avg = sunlight.weekAverage(days);
        answer = `Sunlight logged: ${sunlightRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sunlight.weekAverage(sunlight.loadSunlight(learningDir));
        answer = avg
          ? `Your 7-day sunlight average is ${avg.toFixed(1)}/10.`
          : 'No sunlight logged yet. Try "sunlight 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fresh air log (web v277).
    const freshAirRequest = freshAir.parseFreshAirRequest(latestRequest);
    if (freshAirRequest) {
      let answer;
      if (freshAirRequest.action === 'log') {
        const days = freshAir.logFreshAir(learningDir, freshAirRequest.score);
        const avg = freshAir.weekAverage(days);
        answer = `Fresh air logged: ${freshAirRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = freshAir.weekAverage(freshAir.loadFreshAir(learningDir));
        answer = avg
          ? `Your 7-day fresh air average is ${avg.toFixed(1)}/10.`
          : 'No fresh air logged yet. Try "fresh air 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Movement log (web v278).
    const movementRequest = movement.parseMovementRequest(latestRequest);
    if (movementRequest) {
      let answer;
      if (movementRequest.action === 'log') {
        const days = movement.logMovement(learningDir, movementRequest.score);
        const avg = movement.weekAverage(days);
        answer = `Movement logged: ${movementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = movement.weekAverage(movement.loadMovement(learningDir));
        answer = avg
          ? `Your 7-day movement average is ${avg.toFixed(1)}/10.`
          : 'No movement logged yet. Try "movement 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Posture log (web v280).
    const postureRequest = posture.parsePostureRequest(latestRequest);
    if (postureRequest) {
      let answer;
      if (postureRequest.action === 'log') {
        const days = posture.logPosture(learningDir, postureRequest.score);
        const avg = posture.weekAverage(days);
        answer = `Posture logged: ${postureRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = posture.weekAverage(posture.loadPosture(learningDir));
        answer = avg
          ? `Your 7-day posture average is ${avg.toFixed(1)}/10.`
          : 'No posture logged yet. Try "posture 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Flexibility log (web v281).
    const flexibilityRequest =
      flexibility.parseFlexibilityRequest(latestRequest);
    if (flexibilityRequest) {
      let answer;
      if (flexibilityRequest.action === 'log') {
        const days = flexibility.logFlexibility(
          learningDir, flexibilityRequest.score);
        const avg = flexibility.weekAverage(days);
        answer = `Flexibility logged: ${flexibilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = flexibility.weekAverage(
          flexibility.loadFlexibility(learningDir));
        answer = avg
          ? `Your 7-day flexibility average is ${avg.toFixed(1)}/10.`
          : 'No flexibility logged yet. Try "flexibility 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Strength log (web v283).
    const strengthRequest = strength.parseStrengthRequest(latestRequest);
    if (strengthRequest) {
      let answer;
      if (strengthRequest.action === 'log') {
        const days = strength.logStrength(learningDir, strengthRequest.score);
        const avg = strength.weekAverage(days);
        answer = `Strength logged: ${strengthRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = strength.weekAverage(strength.loadStrength(learningDir));
        answer = avg
          ? `Your 7-day strength average is ${avg.toFixed(1)}/10.`
          : 'No strength logged yet. Try "strength 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Endurance log (web v284).
    const enduranceRequest = endurance.parseEnduranceRequest(latestRequest);
    if (enduranceRequest) {
      let answer;
      if (enduranceRequest.action === 'log') {
        const days = endurance.logEndurance(
          learningDir, enduranceRequest.score);
        const avg = endurance.weekAverage(days);
        answer = `Endurance logged: ${enduranceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = endurance.weekAverage(
          endurance.loadEndurance(learningDir));
        answer = avg
          ? `Your 7-day endurance average is ${avg.toFixed(1)}/10.`
          : 'No endurance logged yet. Try "endurance 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Stamina log (web v286).
    const staminaRequest = stamina.parseStaminaRequest(latestRequest);
    if (staminaRequest) {
      let answer;
      if (staminaRequest.action === 'log') {
        const days = stamina.logStamina(learningDir, staminaRequest.score);
        const avg = stamina.weekAverage(days);
        answer = `Stamina logged: ${staminaRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = stamina.weekAverage(stamina.loadStamina(learningDir));
        answer = avg
          ? `Your 7-day stamina average is ${avg.toFixed(1)}/10.`
          : 'No stamina logged yet. Try "stamina 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Agility log (web v287).
    const agilityRequest = agility.parseAgilityRequest(latestRequest);
    if (agilityRequest) {
      let answer;
      if (agilityRequest.action === 'log') {
        const days = agility.logAgility(learningDir, agilityRequest.score);
        const avg = agility.weekAverage(days);
        answer = `Agility logged: ${agilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = agility.weekAverage(agility.loadAgility(learningDir));
        answer = avg
          ? `Your 7-day agility average is ${avg.toFixed(1)}/10.`
          : 'No agility logged yet. Try "agility 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Coordination log (web v289).
    const coordinationRequest =
      coordination.parseCoordinationRequest(latestRequest);
    if (coordinationRequest) {
      let answer;
      if (coordinationRequest.action === 'log') {
        const days = coordination.logCoordination(
          learningDir, coordinationRequest.score);
        const avg = coordination.weekAverage(days);
        answer = `Coordination logged: ${coordinationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = coordination.weekAverage(
          coordination.loadCoordination(learningDir));
        answer = avg
          ? `Your 7-day coordination average is ${avg.toFixed(1)}/10.`
          : 'No coordination logged yet. Try "coordination 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Speed log (web v290).
    const speedRequest = speed.parseSpeedRequest(latestRequest);
    if (speedRequest) {
      let answer;
      if (speedRequest.action === 'log') {
        const days = speed.logSpeed(learningDir, speedRequest.score);
        const avg = speed.weekAverage(days);
        answer = `Speed logged: ${speedRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = speed.weekAverage(speed.loadSpeed(learningDir));
        answer = avg
          ? `Your 7-day speed average is ${avg.toFixed(1)}/10.`
          : 'No speed logged yet. Try "speed 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Power log (web v292).
    const powerRequest = power.parsePowerRequest(latestRequest);
    if (powerRequest) {
      let answer;
      if (powerRequest.action === 'log') {
        const days = power.logPower(learningDir, powerRequest.score);
        const avg = power.weekAverage(days);
        answer = `Power logged: ${powerRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = power.weekAverage(power.loadPower(learningDir));
        answer = avg
          ? `Your 7-day power average is ${avg.toFixed(1)}/10.`
          : 'No power logged yet. Try "power 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Recovery log (web v293).
    const recoveryRequest = recovery.parseRecoveryRequest(latestRequest);
    if (recoveryRequest) {
      let answer;
      if (recoveryRequest.action === 'log') {
        const days = recovery.logRecovery(learningDir, recoveryRequest.score);
        const avg = recovery.weekAverage(days);
        answer = `Recovery logged: ${recoveryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = recovery.weekAverage(recovery.loadRecovery(learningDir));
        answer = avg
          ? `Your 7-day recovery average is ${avg.toFixed(1)}/10.`
          : 'No recovery logged yet. Try "recovery 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Readiness log (web v295).
    const readinessRequest = readiness.parseReadinessRequest(latestRequest);
    if (readinessRequest) {
      let answer;
      if (readinessRequest.action === 'log') {
        const days = readiness.logReadiness(
          learningDir, readinessRequest.score);
        const avg = readiness.weekAverage(days);
        answer = `Readiness logged: ${readinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = readiness.weekAverage(
          readiness.loadReadiness(learningDir));
        answer = avg
          ? `Your 7-day readiness average is ${avg.toFixed(1)}/10.`
          : 'No readiness logged yet. Try "readiness 8/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Vitality log (web v296).
    const vitalityRequest = vitality.parseVitalityRequest(latestRequest);
    if (vitalityRequest) {
      let answer;
      if (vitalityRequest.action === 'log') {
        const days = vitality.logVitality(learningDir, vitalityRequest.score);
        const avg = vitality.weekAverage(days);
        answer = `Vitality logged: ${vitalityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = vitality.weekAverage(vitality.loadVitality(learningDir));
        answer = avg
          ? `Your 7-day vitality average is ${avg.toFixed(1)}/10.`
          : 'No vitality logged yet. Try "vitality 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Vigour log (web v298).
    const vigourRequest = vigour.parseVigourRequest(latestRequest);
    if (vigourRequest) {
      let answer;
      if (vigourRequest.action === 'log') {
        const days = vigour.logVigour(learningDir, vigourRequest.score);
        const avg = vigour.weekAverage(days);
        answer = `Vigour logged: ${vigourRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = vigour.weekAverage(vigour.loadVigour(learningDir));
        answer = avg
          ? `Your 7-day vigour average is ${avg.toFixed(1)}/10.`
          : 'No vigour logged yet. Try "vigour 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Zest log (web v299).
    const zestRequest = zest.parseZestRequest(latestRequest);
    if (zestRequest) {
      let answer;
      if (zestRequest.action === 'log') {
        const days = zest.logZest(learningDir, zestRequest.score);
        const avg = zest.weekAverage(days);
        answer = `Zest logged: ${zestRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = zest.weekAverage(zest.loadZest(learningDir));
        answer = avg
          ? `Your 7-day zest average is ${avg.toFixed(1)}/10.`
          : 'No zest logged yet. Try "zest 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Enthusiasm log (web v301).
    const enthusiasmRequest =
      enthusiasm.parseEnthusiasmRequest(latestRequest);
    if (enthusiasmRequest) {
      let answer;
      if (enthusiasmRequest.action === 'log') {
        const days = enthusiasm.logEnthusiasm(
          learningDir, enthusiasmRequest.score);
        const avg = enthusiasm.weekAverage(days);
        answer = `Enthusiasm logged: ${enthusiasmRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = enthusiasm.weekAverage(
          enthusiasm.loadEnthusiasm(learningDir));
        answer = avg
          ? `Your 7-day enthusiasm average is ${avg.toFixed(1)}/10.`
          : 'No enthusiasm logged yet. Try "enthusiasm 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Passion log (web v302).
    const passionRequest = passion.parsePassionRequest(latestRequest);
    if (passionRequest) {
      let answer;
      if (passionRequest.action === 'log') {
        const days = passion.logPassion(learningDir, passionRequest.score);
        const avg = passion.weekAverage(days);
        answer = `Passion logged: ${passionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = passion.weekAverage(passion.loadPassion(learningDir));
        answer = avg
          ? `Your 7-day passion average is ${avg.toFixed(1)}/10.`
          : 'No passion logged yet. Try "passion 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Drive log (web v304).
    const driveRequest = drive.parseDriveRequest(latestRequest);
    if (driveRequest) {
      let answer;
      if (driveRequest.action === 'log') {
        const days = drive.logDrive(learningDir, driveRequest.score);
        const avg = drive.weekAverage(days);
        answer = `Drive logged: ${driveRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = drive.weekAverage(drive.loadDrive(learningDir));
        answer = avg
          ? `Your 7-day drive average is ${avg.toFixed(1)}/10.`
          : 'No drive logged yet. Try "drive 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ambition log (web v305).
    const ambitionRequest = ambition.parseAmbitionRequest(latestRequest);
    if (ambitionRequest) {
      let answer;
      if (ambitionRequest.action === 'log') {
        const days = ambition.logAmbition(learningDir, ambitionRequest.score);
        const avg = ambition.weekAverage(days);
        answer = `Ambition logged: ${ambitionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ambition.weekAverage(ambition.loadAmbition(learningDir));
        answer = avg
          ? `Your 7-day ambition average is ${avg.toFixed(1)}/10.`
          : 'No ambition logged yet. Try "ambition 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Vision log (web v307).
    const visionRequest = vision.parseVisionRequest(latestRequest);
    if (visionRequest) {
      let answer;
      if (visionRequest.action === 'log') {
        const days = vision.logVision(learningDir, visionRequest.score);
        const avg = vision.weekAverage(days);
        answer = `Vision logged: ${visionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = vision.weekAverage(vision.loadVision(learningDir));
        answer = avg
          ? `Your 7-day vision average is ${avg.toFixed(1)}/10.`
          : 'No vision logged yet. Try "vision 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Inspiration log (web v321).
    const inspirationRequest =
      inspiration.parseInspirationRequest(latestRequest);
    if (inspirationRequest) {
      let answer;
      if (inspirationRequest.action === 'log') {
        const days = inspiration.logInspiration(
          learningDir, inspirationRequest.score);
        const avg = inspiration.weekAverage(days);
        answer = `Inspiration logged: ${inspirationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = inspiration.weekAverage(
          inspiration.loadInspiration(learningDir));
        answer = avg
          ? `Your 7-day inspiration average is ${avg.toFixed(1)}/10.`
          : 'No inspiration logged yet. Try "inspiration 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Determination log (web v322).
    const determinationRequest = determination.parseDeterminationRequest(latestRequest);
    if (determinationRequest) {
      let answer;
      if (determinationRequest.action === 'log') {
        const days = determination.logDetermination(learningDir, determinationRequest.score);
        const avg = determination.weekAverage(days);
        answer = `Determination logged: ${determinationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = determination.weekAverage(determination.loadDetermination(learningDir));
        answer = avg
          ? `Your 7-day determination average is ${avg.toFixed(1)}/10.`
          : 'No determination logged yet. Try "determination 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Perseverance log (web v323).
    const perseveranceRequest = perseverance.parsePerseveranceRequest(latestRequest);
    if (perseveranceRequest) {
      let answer;
      if (perseveranceRequest.action === 'log') {
        const days = perseverance.logPerseverance(learningDir, perseveranceRequest.score);
        const avg = perseverance.weekAverage(days);
        answer = `Perseverance logged: ${perseveranceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = perseverance.weekAverage(perseverance.loadPerseverance(learningDir));
        answer = avg
          ? `Your 7-day perseverance average is ${avg.toFixed(1)}/10.`
          : 'No perseverance logged yet. Try "perseverance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Grit log (web v324).
    const gritRequest = grit.parseGritRequest(latestRequest);
    if (gritRequest) {
      let answer;
      if (gritRequest.action === 'log') {
        const days = grit.logGrit(learningDir, gritRequest.score);
        const avg = grit.weekAverage(days);
        answer = `Grit logged: ${gritRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = grit.weekAverage(grit.loadGrit(learningDir));
        answer = avg
          ? `Your 7-day grit average is ${avg.toFixed(1)}/10.`
          : 'No grit logged yet. Try "grit 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wellbeing log (web v325).
    const wellbeingRequest = wellbeing.parseWellbeingRequest(latestRequest);
    if (wellbeingRequest) {
      let answer;
      if (wellbeingRequest.action === 'log') {
        const days = wellbeing.logWellbeing(learningDir, wellbeingRequest.score);
        const avg = wellbeing.weekAverage(days);
        answer = `Wellbeing logged: ${wellbeingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wellbeing.weekAverage(wellbeing.loadWellbeing(learningDir));
        answer = avg
          ? `Your 7-day wellbeing average is ${avg.toFixed(1)}/10.`
          : 'No wellbeing logged yet. Try "wellbeing 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wellness log (web v326).
    const wellnessRequest = wellness.parseWellnessRequest(latestRequest);
    if (wellnessRequest) {
      let answer;
      if (wellnessRequest.action === 'log') {
        const days = wellness.logWellness(learningDir, wellnessRequest.score);
        const avg = wellness.weekAverage(days);
        answer = `Wellness logged: ${wellnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wellness.weekAverage(wellness.loadWellness(learningDir));
        answer = avg
          ? `Your 7-day wellness average is ${avg.toFixed(1)}/10.`
          : 'No wellness logged yet. Try "wellness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Health log (web v327).
    const healthRequest = health.parseHealthRequest(latestRequest);
    if (healthRequest) {
      let answer;
      if (healthRequest.action === 'log') {
        const days = health.logHealth(learningDir, healthRequest.score);
        const avg = health.weekAverage(days);
        answer = `Health logged: ${healthRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = health.weekAverage(health.loadHealth(learningDir));
        answer = avg
          ? `Your 7-day health average is ${avg.toFixed(1)}/10.`
          : 'No health logged yet. Try "health 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fitness log (web v328).
    const fitnessRequest = fitness.parseFitnessRequest(latestRequest);
    if (fitnessRequest) {
      let answer;
      if (fitnessRequest.action === 'log') {
        const days = fitness.logFitness(learningDir, fitnessRequest.score);
        const avg = fitness.weekAverage(days);
        answer = `Fitness logged: ${fitnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fitness.weekAverage(fitness.loadFitness(learningDir));
        answer = avg
          ? `Your 7-day fitness average is ${avg.toFixed(1)}/10.`
          : 'No fitness logged yet. Try "fitness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nutrition log (web v329).
    const nutritionRequest = nutrition.parseNutritionRequest(latestRequest);
    if (nutritionRequest) {
      let answer;
      if (nutritionRequest.action === 'log') {
        const days = nutrition.logNutrition(learningDir, nutritionRequest.score);
        const avg = nutrition.weekAverage(days);
        answer = `Nutrition logged: ${nutritionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nutrition.weekAverage(nutrition.loadNutrition(learningDir));
        answer = avg
          ? `Your 7-day nutrition average is ${avg.toFixed(1)}/10.`
          : 'No nutrition logged yet. Try "nutrition 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Hydration log (web v330).
    const hydrationRequest = hydration.parseHydrationRequest(latestRequest);
    if (hydrationRequest) {
      let answer;
      if (hydrationRequest.action === 'log') {
        const days = hydration.logHydration(learningDir, hydrationRequest.score);
        const avg = hydration.weekAverage(days);
        answer = `Hydration logged: ${hydrationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = hydration.weekAverage(hydration.loadHydration(learningDir));
        answer = avg
          ? `Your 7-day hydration average is ${avg.toFixed(1)}/10.`
          : 'No hydration logged yet. Try "hydration 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Rest log (web v331).
    const restRequest = rest.parseRestRequest(latestRequest);
    if (restRequest) {
      let answer;
      if (restRequest.action === 'log') {
        const days = rest.logRest(learningDir, restRequest.score);
        const avg = rest.weekAverage(days);
        answer = `Rest logged: ${restRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = rest.weekAverage(rest.loadRest(learningDir));
        answer = avg
          ? `Your 7-day rest average is ${avg.toFixed(1)}/10.`
          : 'No rest logged yet. Try "rest 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Relaxation log (web v332).
    const relaxationRequest = relaxation.parseRelaxationRequest(latestRequest);
    if (relaxationRequest) {
      let answer;
      if (relaxationRequest.action === 'log') {
        const days = relaxation.logRelaxation(learningDir, relaxationRequest.score);
        const avg = relaxation.weekAverage(days);
        answer = `Relaxation logged: ${relaxationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = relaxation.weekAverage(relaxation.loadRelaxation(learningDir));
        answer = avg
          ? `Your 7-day relaxation average is ${avg.toFixed(1)}/10.`
          : 'No relaxation logged yet. Try "relaxation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Teamwork log (web v333).
    const teamworkRequest = teamwork.parseTeamworkRequest(latestRequest);
    if (teamworkRequest) {
      let answer;
      if (teamworkRequest.action === 'log') {
        const days = teamwork.logTeamwork(learningDir, teamworkRequest.score);
        const avg = teamwork.weekAverage(days);
        answer = `Teamwork logged: ${teamworkRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = teamwork.weekAverage(teamwork.loadTeamwork(learningDir));
        answer = avg
          ? `Your 7-day teamwork average is ${avg.toFixed(1)}/10.`
          : 'No teamwork logged yet. Try "teamwork 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Leadership log (web v334).
    const leadershipRequest = leadership.parseLeadershipRequest(latestRequest);
    if (leadershipRequest) {
      let answer;
      if (leadershipRequest.action === 'log') {
        const days = leadership.logLeadership(learningDir, leadershipRequest.score);
        const avg = leadership.weekAverage(days);
        answer = `Leadership logged: ${leadershipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = leadership.weekAverage(leadership.loadLeadership(learningDir));
        answer = avg
          ? `Your 7-day leadership average is ${avg.toFixed(1)}/10.`
          : 'No leadership logged yet. Try "leadership 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Communication log (web v335).
    const communicationRequest = communication.parseCommunicationRequest(latestRequest);
    if (communicationRequest) {
      let answer;
      if (communicationRequest.action === 'log') {
        const days = communication.logCommunication(learningDir, communicationRequest.score);
        const avg = communication.weekAverage(days);
        answer = `Communication logged: ${communicationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = communication.weekAverage(communication.loadCommunication(learningDir));
        answer = avg
          ? `Your 7-day communication average is ${avg.toFixed(1)}/10.`
          : 'No communication logged yet. Try "communication 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Learning Score log (web v336).
    const learning_scoreRequest = learning_score.parseLearningScoreRequest(latestRequest);
    if (learning_scoreRequest) {
      let answer;
      if (learning_scoreRequest.action === 'log') {
        const days = learning_score.logLearningScore(learningDir, learning_scoreRequest.score);
        const avg = learning_score.weekAverage(days);
        answer = `Learning Score logged: ${learning_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = learning_score.weekAverage(learning_score.loadLearningScore(learningDir));
        answer = avg
          ? `Your 7-day learning score average is ${avg.toFixed(1)}/10.`
          : 'No learning score logged yet. Try "learning score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Study log (web v338).
    const studyRequest = study.parseStudyRequest(latestRequest);
    if (studyRequest) {
      let answer;
      if (studyRequest.action === 'log') {
        const days = study.logStudy(learningDir, studyRequest.score);
        const avg = study.weekAverage(days);
        answer = `Study logged: ${studyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = study.weekAverage(study.loadStudy(learningDir));
        answer = avg
          ? `Your 7-day study average is ${avg.toFixed(1)}/10.`
          : 'No study logged yet. Try "study 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Coding log (web v339).
    const codingRequest = coding.parseCodingRequest(latestRequest);
    if (codingRequest) {
      let answer;
      if (codingRequest.action === 'log') {
        const days = coding.logCoding(learningDir, codingRequest.score);
        const avg = coding.weekAverage(days);
        answer = `Coding logged: ${codingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = coding.weekAverage(coding.loadCoding(learningDir));
        answer = avg
          ? `Your 7-day coding average is ${avg.toFixed(1)}/10.`
          : 'No coding logged yet. Try "coding 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Writing log (web v340).
    const writingRequest = writing.parseWritingRequest(latestRequest);
    if (writingRequest) {
      let answer;
      if (writingRequest.action === 'log') {
        const days = writing.logWriting(learningDir, writingRequest.score);
        const avg = writing.weekAverage(days);
        answer = `Writing logged: ${writingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = writing.weekAverage(writing.loadWriting(learningDir));
        answer = avg
          ? `Your 7-day writing average is ${avg.toFixed(1)}/10.`
          : 'No writing logged yet. Try "writing 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Music log (web v341).
    const musicRequest = music.parseMusicRequest(latestRequest);
    if (musicRequest) {
      let answer;
      if (musicRequest.action === 'log') {
        const days = music.logMusic(learningDir, musicRequest.score);
        const avg = music.weekAverage(days);
        answer = `Music logged: ${musicRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = music.weekAverage(music.loadMusic(learningDir));
        answer = avg
          ? `Your 7-day music average is ${avg.toFixed(1)}/10.`
          : 'No music logged yet. Try "music 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Art log (web v342).
    const artRequest = art.parseArtRequest(latestRequest);
    if (artRequest) {
      let answer;
      if (artRequest.action === 'log') {
        const days = art.logArt(learningDir, artRequest.score);
        const avg = art.weekAverage(days);
        answer = `Art logged: ${artRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = art.weekAverage(art.loadArt(learningDir));
        answer = avg
          ? `Your 7-day art average is ${avg.toFixed(1)}/10.`
          : 'No art logged yet. Try "art 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Family log (web v343).
    const familyRequest = family.parseFamilyRequest(latestRequest);
    if (familyRequest) {
      let answer;
      if (familyRequest.action === 'log') {
        const days = family.logFamily(learningDir, familyRequest.score);
        const avg = family.weekAverage(days);
        answer = `Family logged: ${familyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = family.weekAverage(family.loadFamily(learningDir));
        answer = avg
          ? `Your 7-day family average is ${avg.toFixed(1)}/10.`
          : 'No family logged yet. Try "family 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Friendship log (web v344).
    const friendshipRequest = friendship.parseFriendshipRequest(latestRequest);
    if (friendshipRequest) {
      let answer;
      if (friendshipRequest.action === 'log') {
        const days = friendship.logFriendship(learningDir, friendshipRequest.score);
        const avg = friendship.weekAverage(days);
        answer = `Friendship logged: ${friendshipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = friendship.weekAverage(friendship.loadFriendship(learningDir));
        answer = avg
          ? `Your 7-day friendship average is ${avg.toFixed(1)}/10.`
          : 'No friendship logged yet. Try "friendship 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Work Score log (web v345).
    const work_scoreRequest = work_score.parseWorkScoreRequest(latestRequest);
    if (work_scoreRequest) {
      let answer;
      if (work_scoreRequest.action === 'log') {
        const days = work_score.logWorkScore(learningDir, work_scoreRequest.score);
        const avg = work_score.weekAverage(days);
        answer = `Work Score logged: ${work_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = work_score.weekAverage(work_score.loadWorkScore(learningDir));
        answer = avg
          ? `Your 7-day work score average is ${avg.toFixed(1)}/10.`
          : 'No work score logged yet. Try "work score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Home Score log (web v346).
    const home_scoreRequest = home_score.parseHomeScoreRequest(latestRequest);
    if (home_scoreRequest) {
      let answer;
      if (home_scoreRequest.action === 'log') {
        const days = home_score.logHomeScore(learningDir, home_scoreRequest.score);
        const avg = home_score.weekAverage(days);
        answer = `Home Score logged: ${home_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = home_score.weekAverage(home_score.loadHomeScore(learningDir));
        answer = avg
          ? `Your 7-day home score average is ${avg.toFixed(1)}/10.`
          : 'No home score logged yet. Try "home score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Money Score log (web v347).
    const money_scoreRequest = money_score.parseMoneyScoreRequest(latestRequest);
    if (money_scoreRequest) {
      let answer;
      if (money_scoreRequest.action === 'log') {
        const days = money_score.logMoneyScore(learningDir, money_scoreRequest.score);
        const avg = money_score.weekAverage(days);
        answer = `Money Score logged: ${money_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = money_score.weekAverage(money_score.loadMoneyScore(learningDir));
        answer = avg
          ? `Your 7-day money score average is ${avg.toFixed(1)}/10.`
          : 'No money score logged yet. Try "money score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Time Score log (web v348).
    const time_scoreRequest = time_score.parseTimeScoreRequest(latestRequest);
    if (time_scoreRequest) {
      let answer;
      if (time_scoreRequest.action === 'log') {
        const days = time_score.logTimeScore(learningDir, time_scoreRequest.score);
        const avg = time_score.weekAverage(days);
        answer = `Time Score logged: ${time_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = time_score.weekAverage(time_score.loadTimeScore(learningDir));
        answer = avg
          ? `Your 7-day time score average is ${avg.toFixed(1)}/10.`
          : 'No time score logged yet. Try "time score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Day Score log (web v349).
    const day_scoreRequest = day_score.parseDayScoreRequest(latestRequest);
    if (day_scoreRequest) {
      let answer;
      if (day_scoreRequest.action === 'log') {
        const days = day_score.logDayScore(learningDir, day_scoreRequest.score);
        const avg = day_score.weekAverage(days);
        answer = `Day Score logged: ${day_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = day_score.weekAverage(day_score.loadDayScore(learningDir));
        answer = avg
          ? `Your 7-day day score average is ${avg.toFixed(1)}/10.`
          : 'No day score logged yet. Try "day score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Week Score log (web v350).
    const week_scoreRequest = week_score.parseWeekScoreRequest(latestRequest);
    if (week_scoreRequest) {
      let answer;
      if (week_scoreRequest.action === 'log') {
        const days = week_score.logWeekScore(learningDir, week_scoreRequest.score);
        const avg = week_score.weekAverage(days);
        answer = `Week Score logged: ${week_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = week_score.weekAverage(week_score.loadWeekScore(learningDir));
        answer = avg
          ? `Your 7-day week score average is ${avg.toFixed(1)}/10.`
          : 'No week score logged yet. Try "week score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Life Score log (web v351).
    const life_scoreRequest = life_score.parseLifeScoreRequest(latestRequest);
    if (life_scoreRequest) {
      let answer;
      if (life_scoreRequest.action === 'log') {
        const days = life_score.logLifeScore(learningDir, life_scoreRequest.score);
        const avg = life_score.weekAverage(days);
        answer = `Life Score logged: ${life_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = life_score.weekAverage(life_score.loadLifeScore(learningDir));
        answer = avg
          ? `Your 7-day life score average is ${avg.toFixed(1)}/10.`
          : 'No life score logged yet. Try "life score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Overall Score log (web v352).
    const overall_scoreRequest = overall_score.parseOverallScoreRequest(latestRequest);
    if (overall_scoreRequest) {
      let answer;
      if (overall_scoreRequest.action === 'log') {
        const days = overall_score.logOverallScore(learningDir, overall_scoreRequest.score);
        const avg = overall_score.weekAverage(days);
        answer = `Overall Score logged: ${overall_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = overall_score.weekAverage(overall_score.loadOverallScore(learningDir));
        answer = avg
          ? `Your 7-day overall score average is ${avg.toFixed(1)}/10.`
          : 'No overall score logged yet. Try "overall score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Thankfulness log (web v354).
    const thankfulnessRequest = thankfulness.parseThankfulnessRequest(latestRequest);
    if (thankfulnessRequest) {
      let answer;
      if (thankfulnessRequest.action === 'log') {
        const days = thankfulness.logThankfulness(learningDir, thankfulnessRequest.score);
        const avg = thankfulness.weekAverage(days);
        answer = `Thankfulness logged: ${thankfulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = thankfulness.weekAverage(thankfulness.loadThankfulness(learningDir));
        answer = avg
          ? `Your 7-day thankfulness average is ${avg.toFixed(1)}/10.`
          : 'No thankfulness logged yet. Try "thankfulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Contentment log (web v355).
    const contentmentRequest = contentment.parseContentmentRequest(latestRequest);
    if (contentmentRequest) {
      let answer;
      if (contentmentRequest.action === 'log') {
        const days = contentment.logContentment(learningDir, contentmentRequest.score);
        const avg = contentment.weekAverage(days);
        answer = `Contentment logged: ${contentmentRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = contentment.weekAverage(contentment.loadContentment(learningDir));
        answer = avg
          ? `Your 7-day contentment average is ${avg.toFixed(1)}/10.`
          : 'No contentment logged yet. Try "contentment 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Satisfaction log (web v356).
    const satisfactionRequest = satisfaction.parseSatisfactionRequest(latestRequest);
    if (satisfactionRequest) {
      let answer;
      if (satisfactionRequest.action === 'log') {
        const days = satisfaction.logSatisfaction(learningDir, satisfactionRequest.score);
        const avg = satisfaction.weekAverage(days);
        answer = `Satisfaction logged: ${satisfactionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = satisfaction.weekAverage(satisfaction.loadSatisfaction(learningDir));
        answer = avg
          ? `Your 7-day satisfaction average is ${avg.toFixed(1)}/10.`
          : 'No satisfaction logged yet. Try "satisfaction 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fulfilment log (web v357).
    const fulfilmentRequest = fulfilment.parseFulfilmentRequest(latestRequest);
    if (fulfilmentRequest) {
      let answer;
      if (fulfilmentRequest.action === 'log') {
        const days = fulfilment.logFulfilment(learningDir, fulfilmentRequest.score);
        const avg = fulfilment.weekAverage(days);
        answer = `Fulfilment logged: ${fulfilmentRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fulfilment.weekAverage(fulfilment.loadFulfilment(learningDir));
        answer = avg
          ? `Your 7-day fulfilment average is ${avg.toFixed(1)}/10.`
          : 'No fulfilment logged yet. Try "fulfilment 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Meaning log (web v358).
    const meaningRequest = meaning.parseMeaningRequest(latestRequest);
    if (meaningRequest) {
      let answer;
      if (meaningRequest.action === 'log') {
        const days = meaning.logMeaning(learningDir, meaningRequest.score);
        const avg = meaning.weekAverage(days);
        answer = `Meaning logged: ${meaningRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = meaning.weekAverage(meaning.loadMeaning(learningDir));
        answer = avg
          ? `Your 7-day meaning average is ${avg.toFixed(1)}/10.`
          : 'No meaning logged yet. Try "meaning 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Belonging log (web v359).
    const belongingRequest = belonging.parseBelongingRequest(latestRequest);
    if (belongingRequest) {
      let answer;
      if (belongingRequest.action === 'log') {
        const days = belonging.logBelonging(learningDir, belongingRequest.score);
        const avg = belonging.weekAverage(days);
        answer = `Belonging logged: ${belongingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = belonging.weekAverage(belonging.loadBelonging(learningDir));
        answer = avg
          ? `Your 7-day belonging average is ${avg.toFixed(1)}/10.`
          : 'No belonging logged yet. Try "belonging 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Safety Score log (web v360).
    const safety_scoreRequest = safety_score.parseSafetyScoreRequest(latestRequest);
    if (safety_scoreRequest) {
      let answer;
      if (safety_scoreRequest.action === 'log') {
        const days = safety_score.logSafetyScore(learningDir, safety_scoreRequest.score);
        const avg = safety_score.weekAverage(days);
        answer = `Safety Score logged: ${safety_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = safety_score.weekAverage(safety_score.loadSafetyScore(learningDir));
        answer = avg
          ? `Your 7-day safety score average is ${avg.toFixed(1)}/10.`
          : 'No safety score logged yet. Try "safety score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Comfort log (web v361).
    const comfortRequest = comfort.parseComfortRequest(latestRequest);
    if (comfortRequest) {
      let answer;
      if (comfortRequest.action === 'log') {
        const days = comfort.logComfort(learningDir, comfortRequest.score);
        const avg = comfort.weekAverage(days);
        answer = `Comfort logged: ${comfortRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = comfort.weekAverage(comfort.loadComfort(learningDir));
        answer = avg
          ? `Your 7-day comfort average is ${avg.toFixed(1)}/10.`
          : 'No comfort logged yet. Try "comfort 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ease log (web v362).
    const easeRequest = ease.parseEaseRequest(latestRequest);
    if (easeRequest) {
      let answer;
      if (easeRequest.action === 'log') {
        const days = ease.logEase(learningDir, easeRequest.score);
        const avg = ease.weekAverage(days);
        answer = `Ease logged: ${easeRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ease.weekAverage(ease.loadEase(learningDir));
        answer = avg
          ? `Your 7-day ease average is ${avg.toFixed(1)}/10.`
          : 'No ease logged yet. Try "ease 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Lightness log (web v363).
    const lightnessRequest = lightness.parseLightnessRequest(latestRequest);
    if (lightnessRequest) {
      let answer;
      if (lightnessRequest.action === 'log') {
        const days = lightness.logLightness(learningDir, lightnessRequest.score);
        const avg = lightness.weekAverage(days);
        answer = `Lightness logged: ${lightnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = lightness.weekAverage(lightness.loadLightness(learningDir));
        answer = avg
          ? `Your 7-day lightness average is ${avg.toFixed(1)}/10.`
          : 'No lightness logged yet. Try "lightness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Brightness log (web v364).
    const brightnessRequest = brightness.parseBrightnessRequest(latestRequest);
    if (brightnessRequest) {
      let answer;
      if (brightnessRequest.action === 'log') {
        const days = brightness.logBrightness(learningDir, brightnessRequest.score);
        const avg = brightness.weekAverage(days);
        answer = `Brightness logged: ${brightnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = brightness.weekAverage(brightness.loadBrightness(learningDir));
        answer = avg
          ? `Your 7-day brightness average is ${avg.toFixed(1)}/10.`
          : 'No brightness logged yet. Try "brightness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Warmth log (web v365).
    const warmthRequest = warmth.parseWarmthRequest(latestRequest);
    if (warmthRequest) {
      let answer;
      if (warmthRequest.action === 'log') {
        const days = warmth.logWarmth(learningDir, warmthRequest.score);
        const avg = warmth.weekAverage(days);
        answer = `Warmth logged: ${warmthRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = warmth.weekAverage(warmth.loadWarmth(learningDir));
        answer = avg
          ? `Your 7-day warmth average is ${avg.toFixed(1)}/10.`
          : 'No warmth logged yet. Try "warmth 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Openness log (web v366).
    const opennessRequest = openness.parseOpennessRequest(latestRequest);
    if (opennessRequest) {
      let answer;
      if (opennessRequest.action === 'log') {
        const days = openness.logOpenness(learningDir, opennessRequest.score);
        const avg = openness.weekAverage(days);
        answer = `Openness logged: ${opennessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = openness.weekAverage(openness.loadOpenness(learningDir));
        answer = avg
          ? `Your 7-day openness average is ${avg.toFixed(1)}/10.`
          : 'No openness logged yet. Try "openness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Authenticity log (web v367).
    const authenticityRequest = authenticity.parseAuthenticityRequest(latestRequest);
    if (authenticityRequest) {
      let answer;
      if (authenticityRequest.action === 'log') {
        const days = authenticity.logAuthenticity(learningDir, authenticityRequest.score);
        const avg = authenticity.weekAverage(days);
        answer = `Authenticity logged: ${authenticityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = authenticity.weekAverage(authenticity.loadAuthenticity(learningDir));
        answer = avg
          ? `Your 7-day authenticity average is ${avg.toFixed(1)}/10.`
          : 'No authenticity logged yet. Try "authenticity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Integrity log (web v368).
    const integrityRequest = integrity.parseIntegrityRequest(latestRequest);
    if (integrityRequest) {
      let answer;
      if (integrityRequest.action === 'log') {
        const days = integrity.logIntegrity(learningDir, integrityRequest.score);
        const avg = integrity.weekAverage(days);
        answer = `Integrity logged: ${integrityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = integrity.weekAverage(integrity.loadIntegrity(learningDir));
        answer = avg
          ? `Your 7-day integrity average is ${avg.toFixed(1)}/10.`
          : 'No integrity logged yet. Try "integrity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Responsibility log (web v369).
    const responsibilityRequest = responsibility.parseResponsibilityRequest(latestRequest);
    if (responsibilityRequest) {
      let answer;
      if (responsibilityRequest.action === 'log') {
        const days = responsibility.logResponsibility(learningDir, responsibilityRequest.score);
        const avg = responsibility.weekAverage(days);
        answer = `Responsibility logged: ${responsibilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = responsibility.weekAverage(responsibility.loadResponsibility(learningDir));
        answer = avg
          ? `Your 7-day responsibility average is ${avg.toFixed(1)}/10.`
          : 'No responsibility logged yet. Try "responsibility 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reliability log (web v370).
    const reliabilityRequest = reliability.parseReliabilityRequest(latestRequest);
    if (reliabilityRequest) {
      let answer;
      if (reliabilityRequest.action === 'log') {
        const days = reliability.logReliability(learningDir, reliabilityRequest.score);
        const avg = reliability.weekAverage(days);
        answer = `Reliability logged: ${reliabilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = reliability.weekAverage(reliability.loadReliability(learningDir));
        answer = avg
          ? `Your 7-day reliability average is ${avg.toFixed(1)}/10.`
          : 'No reliability logged yet. Try "reliability 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Consistency log (web v371).
    const consistencyRequest = consistency.parseConsistencyRequest(latestRequest);
    if (consistencyRequest) {
      let answer;
      if (consistencyRequest.action === 'log') {
        const days = consistency.logConsistency(learningDir, consistencyRequest.score);
        const avg = consistency.weekAverage(days);
        answer = `Consistency logged: ${consistencyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = consistency.weekAverage(consistency.loadConsistency(learningDir));
        answer = avg
          ? `Your 7-day consistency average is ${avg.toFixed(1)}/10.`
          : 'No consistency logged yet. Try "consistency 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Punctuality log (web v372).
    const punctualityRequest = punctuality.parsePunctualityRequest(latestRequest);
    if (punctualityRequest) {
      let answer;
      if (punctualityRequest.action === 'log') {
        const days = punctuality.logPunctuality(learningDir, punctualityRequest.score);
        const avg = punctuality.weekAverage(days);
        answer = `Punctuality logged: ${punctualityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = punctuality.weekAverage(punctuality.loadPunctuality(learningDir));
        answer = avg
          ? `Your 7-day punctuality average is ${avg.toFixed(1)}/10.`
          : 'No punctuality logged yet. Try "punctuality 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Organisation log (web v373).
    const organisationRequest = organisation.parseOrganisationRequest(latestRequest);
    if (organisationRequest) {
      let answer;
      if (organisationRequest.action === 'log') {
        const days = organisation.logOrganisation(learningDir, organisationRequest.score);
        const avg = organisation.weekAverage(days);
        answer = `Organisation logged: ${organisationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = organisation.weekAverage(organisation.loadOrganisation(learningDir));
        answer = avg
          ? `Your 7-day organisation average is ${avg.toFixed(1)}/10.`
          : 'No organisation logged yet. Try "organisation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Tidiness log (web v374).
    const tidinessRequest = tidiness.parseTidinessRequest(latestRequest);
    if (tidinessRequest) {
      let answer;
      if (tidinessRequest.action === 'log') {
        const days = tidiness.logTidiness(learningDir, tidinessRequest.score);
        const avg = tidiness.weekAverage(days);
        answer = `Tidiness logged: ${tidinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = tidiness.weekAverage(tidiness.loadTidiness(learningDir));
        answer = avg
          ? `Your 7-day tidiness average is ${avg.toFixed(1)}/10.`
          : 'No tidiness logged yet. Try "tidiness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Cleanliness log (web v375).
    const cleanlinessRequest = cleanliness.parseCleanlinessRequest(latestRequest);
    if (cleanlinessRequest) {
      let answer;
      if (cleanlinessRequest.action === 'log') {
        const days = cleanliness.logCleanliness(learningDir, cleanlinessRequest.score);
        const avg = cleanliness.weekAverage(days);
        answer = `Cleanliness logged: ${cleanlinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = cleanliness.weekAverage(cleanliness.loadCleanliness(learningDir));
        answer = avg
          ? `Your 7-day cleanliness average is ${avg.toFixed(1)}/10.`
          : 'No cleanliness logged yet. Try "cleanliness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Frugality log (web v376).
    const frugalityRequest = frugality.parseFrugalityRequest(latestRequest);
    if (frugalityRequest) {
      let answer;
      if (frugalityRequest.action === 'log') {
        const days = frugality.logFrugality(learningDir, frugalityRequest.score);
        const avg = frugality.weekAverage(days);
        answer = `Frugality logged: ${frugalityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = frugality.weekAverage(frugality.loadFrugality(learningDir));
        answer = avg
          ? `Your 7-day frugality average is ${avg.toFixed(1)}/10.`
          : 'No frugality logged yet. Try "frugality 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Simplicity log (web v377).
    const simplicityRequest = simplicity.parseSimplicityRequest(latestRequest);
    if (simplicityRequest) {
      let answer;
      if (simplicityRequest.action === 'log') {
        const days = simplicity.logSimplicity(learningDir, simplicityRequest.score);
        const avg = simplicity.weekAverage(days);
        answer = `Simplicity logged: ${simplicityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = simplicity.weekAverage(simplicity.loadSimplicity(learningDir));
        answer = avg
          ? `Your 7-day simplicity average is ${avg.toFixed(1)}/10.`
          : 'No simplicity logged yet. Try "simplicity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Minimalism log (web v378).
    const minimalismRequest = minimalism.parseMinimalismRequest(latestRequest);
    if (minimalismRequest) {
      let answer;
      if (minimalismRequest.action === 'log') {
        const days = minimalism.logMinimalism(learningDir, minimalismRequest.score);
        const avg = minimalism.weekAverage(days);
        answer = `Minimalism logged: ${minimalismRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = minimalism.weekAverage(minimalism.loadMinimalism(learningDir));
        answer = avg
          ? `Your 7-day minimalism average is ${avg.toFixed(1)}/10.`
          : 'No minimalism logged yet. Try "minimalism 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sustainability log (web v379).
    const sustainabilityRequest = sustainability.parseSustainabilityRequest(latestRequest);
    if (sustainabilityRequest) {
      let answer;
      if (sustainabilityRequest.action === 'log') {
        const days = sustainability.logSustainability(learningDir, sustainabilityRequest.score);
        const avg = sustainability.weekAverage(days);
        answer = `Sustainability logged: ${sustainabilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sustainability.weekAverage(sustainability.loadSustainability(learningDir));
        answer = avg
          ? `Your 7-day sustainability average is ${avg.toFixed(1)}/10.`
          : 'No sustainability logged yet. Try "sustainability 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Eco Score log (web v380).
    const eco_scoreRequest = eco_score.parseEcoScoreRequest(latestRequest);
    if (eco_scoreRequest) {
      let answer;
      if (eco_scoreRequest.action === 'log') {
        const days = eco_score.logEcoScore(learningDir, eco_scoreRequest.score);
        const avg = eco_score.weekAverage(days);
        answer = `Eco Score logged: ${eco_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = eco_score.weekAverage(eco_score.loadEcoScore(learningDir));
        answer = avg
          ? `Your 7-day eco score average is ${avg.toFixed(1)}/10.`
          : 'No eco score logged yet. Try "eco score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Charity log (web v381).
    const charityRequest = charity.parseCharityRequest(latestRequest);
    if (charityRequest) {
      let answer;
      if (charityRequest.action === 'log') {
        const days = charity.logCharity(learningDir, charityRequest.score);
        const avg = charity.weekAverage(days);
        answer = `Charity logged: ${charityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = charity.weekAverage(charity.loadCharity(learningDir));
        answer = avg
          ? `Your 7-day charity average is ${avg.toFixed(1)}/10.`
          : 'No charity logged yet. Try "charity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Volunteering log (web v382).
    const volunteeringRequest = volunteering.parseVolunteeringRequest(latestRequest);
    if (volunteeringRequest) {
      let answer;
      if (volunteeringRequest.action === 'log') {
        const days = volunteering.logVolunteering(learningDir, volunteeringRequest.score);
        const avg = volunteering.weekAverage(days);
        answer = `Volunteering logged: ${volunteeringRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = volunteering.weekAverage(volunteering.loadVolunteering(learningDir));
        answer = avg
          ? `Your 7-day volunteering average is ${avg.toFixed(1)}/10.`
          : 'No volunteering logged yet. Try "volunteering 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Community log (web v383).
    const communityRequest = community.parseCommunityRequest(latestRequest);
    if (communityRequest) {
      let answer;
      if (communityRequest.action === 'log') {
        const days = community.logCommunity(learningDir, communityRequest.score);
        const avg = community.weekAverage(days);
        answer = `Community logged: ${communityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = community.weekAverage(community.loadCommunity(learningDir));
        answer = avg
          ? `Your 7-day community average is ${avg.toFixed(1)}/10.`
          : 'No community logged yet. Try "community 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Neighbourliness log (web v384).
    const neighbourlinessRequest = neighbourliness.parseNeighbourlinessRequest(latestRequest);
    if (neighbourlinessRequest) {
      let answer;
      if (neighbourlinessRequest.action === 'log') {
        const days = neighbourliness.logNeighbourliness(learningDir, neighbourlinessRequest.score);
        const avg = neighbourliness.weekAverage(days);
        answer = `Neighbourliness logged: ${neighbourlinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = neighbourliness.weekAverage(neighbourliness.loadNeighbourliness(learningDir));
        answer = avg
          ? `Your 7-day neighbourliness average is ${avg.toFixed(1)}/10.`
          : 'No neighbourliness logged yet. Try "neighbourliness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Hospitality log (web v385).
    const hospitalityRequest = hospitality.parseHospitalityRequest(latestRequest);
    if (hospitalityRequest) {
      let answer;
      if (hospitalityRequest.action === 'log') {
        const days = hospitality.logHospitality(learningDir, hospitalityRequest.score);
        const avg = hospitality.weekAverage(days);
        answer = `Hospitality logged: ${hospitalityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = hospitality.weekAverage(hospitality.loadHospitality(learningDir));
        answer = avg
          ? `Your 7-day hospitality average is ${avg.toFixed(1)}/10.`
          : 'No hospitality logged yet. Try "hospitality 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mentoring log (web v386).
    const mentoringRequest = mentoring.parseMentoringRequest(latestRequest);
    if (mentoringRequest) {
      let answer;
      if (mentoringRequest.action === 'log') {
        const days = mentoring.logMentoring(learningDir, mentoringRequest.score);
        const avg = mentoring.weekAverage(days);
        answer = `Mentoring logged: ${mentoringRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mentoring.weekAverage(mentoring.loadMentoring(learningDir));
        answer = avg
          ? `Your 7-day mentoring average is ${avg.toFixed(1)}/10.`
          : 'No mentoring logged yet. Try "mentoring 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Teaching log (web v387).
    const teachingRequest = teaching.parseTeachingRequest(latestRequest);
    if (teachingRequest) {
      let answer;
      if (teachingRequest.action === 'log') {
        const days = teaching.logTeaching(learningDir, teachingRequest.score);
        const avg = teaching.weekAverage(days);
        answer = `Teaching logged: ${teachingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = teaching.weekAverage(teaching.loadTeaching(learningDir));
        answer = avg
          ? `Your 7-day teaching average is ${avg.toFixed(1)}/10.`
          : 'No teaching logged yet. Try "teaching 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Coaching log (web v388).
    const coachingRequest = coaching.parseCoachingRequest(latestRequest);
    if (coachingRequest) {
      let answer;
      if (coachingRequest.action === 'log') {
        const days = coaching.logCoaching(learningDir, coachingRequest.score);
        const avg = coaching.weekAverage(days);
        answer = `Coaching logged: ${coachingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = coaching.weekAverage(coaching.loadCoaching(learningDir));
        answer = avg
          ? `Your 7-day coaching average is ${avg.toFixed(1)}/10.`
          : 'No coaching logged yet. Try "coaching 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Listening log (web v389).
    const listeningRequest = listening.parseListeningRequest(latestRequest);
    if (listeningRequest) {
      let answer;
      if (listeningRequest.action === 'log') {
        const days = listening.logListening(learningDir, listeningRequest.score);
        const avg = listening.weekAverage(days);
        answer = `Listening logged: ${listeningRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = listening.weekAverage(listening.loadListening(learningDir));
        answer = avg
          ? `Your 7-day listening average is ${avg.toFixed(1)}/10.`
          : 'No listening logged yet. Try "listening 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Empathy log (web v390).
    const empathyRequest = empathy.parseEmpathyRequest(latestRequest);
    if (empathyRequest) {
      let answer;
      if (empathyRequest.action === 'log') {
        const days = empathy.logEmpathy(learningDir, empathyRequest.score);
        const avg = empathy.weekAverage(days);
        answer = `Empathy logged: ${empathyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = empathy.weekAverage(empathy.loadEmpathy(learningDir));
        answer = avg
          ? `Your 7-day empathy average is ${avg.toFixed(1)}/10.`
          : 'No empathy logged yet. Try "empathy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Understanding log (web v391).
    const understandingRequest = understanding.parseUnderstandingRequest(latestRequest);
    if (understandingRequest) {
      let answer;
      if (understandingRequest.action === 'log') {
        const days = understanding.logUnderstanding(learningDir, understandingRequest.score);
        const avg = understanding.weekAverage(days);
        answer = `Understanding logged: ${understandingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = understanding.weekAverage(understanding.loadUnderstanding(learningDir));
        answer = avg
          ? `Your 7-day understanding average is ${avg.toFixed(1)}/10.`
          : 'No understanding logged yet. Try "understanding 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Tolerance log (web v392).
    const toleranceRequest = tolerance.parseToleranceRequest(latestRequest);
    if (toleranceRequest) {
      let answer;
      if (toleranceRequest.action === 'log') {
        const days = tolerance.logTolerance(learningDir, toleranceRequest.score);
        const avg = tolerance.weekAverage(days);
        answer = `Tolerance logged: ${toleranceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = tolerance.weekAverage(tolerance.loadTolerance(learningDir));
        answer = avg
          ? `Your 7-day tolerance average is ${avg.toFixed(1)}/10.`
          : 'No tolerance logged yet. Try "tolerance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Respect log (web v393).
    const respectRequest = respect.parseRespectRequest(latestRequest);
    if (respectRequest) {
      let answer;
      if (respectRequest.action === 'log') {
        const days = respect.logRespect(learningDir, respectRequest.score);
        const avg = respect.weekAverage(days);
        answer = `Respect logged: ${respectRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = respect.weekAverage(respect.loadRespect(learningDir));
        answer = avg
          ? `Your 7-day respect average is ${avg.toFixed(1)}/10.`
          : 'No respect logged yet. Try "respect 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fairness log (web v394).
    const fairnessRequest = fairness.parseFairnessRequest(latestRequest);
    if (fairnessRequest) {
      let answer;
      if (fairnessRequest.action === 'log') {
        const days = fairness.logFairness(learningDir, fairnessRequest.score);
        const avg = fairness.weekAverage(days);
        answer = `Fairness logged: ${fairnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fairness.weekAverage(fairness.loadFairness(learningDir));
        answer = avg
          ? `Your 7-day fairness average is ${avg.toFixed(1)}/10.`
          : 'No fairness logged yet. Try "fairness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Justice log (web v395).
    const justiceRequest = justice.parseJusticeRequest(latestRequest);
    if (justiceRequest) {
      let answer;
      if (justiceRequest.action === 'log') {
        const days = justice.logJustice(learningDir, justiceRequest.score);
        const avg = justice.weekAverage(days);
        answer = `Justice logged: ${justiceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = justice.weekAverage(justice.loadJustice(learningDir));
        answer = avg
          ? `Your 7-day justice average is ${avg.toFixed(1)}/10.`
          : 'No justice logged yet. Try "justice 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mercy log (web v396).
    const mercyRequest = mercy.parseMercyRequest(latestRequest);
    if (mercyRequest) {
      let answer;
      if (mercyRequest.action === 'log') {
        const days = mercy.logMercy(learningDir, mercyRequest.score);
        const avg = mercy.weekAverage(days);
        answer = `Mercy logged: ${mercyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mercy.weekAverage(mercy.loadMercy(learningDir));
        answer = avg
          ? `Your 7-day mercy average is ${avg.toFixed(1)}/10.`
          : 'No mercy logged yet. Try "mercy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Grace log (web v397).
    const graceRequest = grace.parseGraceRequest(latestRequest);
    if (graceRequest) {
      let answer;
      if (graceRequest.action === 'log') {
        const days = grace.logGrace(learningDir, graceRequest.score);
        const avg = grace.weekAverage(days);
        answer = `Grace logged: ${graceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = grace.weekAverage(grace.loadGrace(learningDir));
        answer = avg
          ? `Your 7-day grace average is ${avg.toFixed(1)}/10.`
          : 'No grace logged yet. Try "grace 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Dignity log (web v398).
    const dignityRequest = dignity.parseDignityRequest(latestRequest);
    if (dignityRequest) {
      let answer;
      if (dignityRequest.action === 'log') {
        const days = dignity.logDignity(learningDir, dignityRequest.score);
        const avg = dignity.weekAverage(days);
        answer = `Dignity logged: ${dignityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = dignity.weekAverage(dignity.loadDignity(learningDir));
        answer = avg
          ? `Your 7-day dignity average is ${avg.toFixed(1)}/10.`
          : 'No dignity logged yet. Try "dignity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Honour log (web v399).
    const honourRequest = honour.parseHonourRequest(latestRequest);
    if (honourRequest) {
      let answer;
      if (honourRequest.action === 'log') {
        const days = honour.logHonour(learningDir, honourRequest.score);
        const avg = honour.weekAverage(days);
        answer = `Honour logged: ${honourRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = honour.weekAverage(honour.loadHonour(learningDir));
        answer = avg
          ? `Your 7-day honour average is ${avg.toFixed(1)}/10.`
          : 'No honour logged yet. Try "honour 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Loyalty log (web v400).
    const loyaltyRequest = loyalty.parseLoyaltyRequest(latestRequest);
    if (loyaltyRequest) {
      let answer;
      if (loyaltyRequest.action === 'log') {
        const days = loyalty.logLoyalty(learningDir, loyaltyRequest.score);
        const avg = loyalty.weekAverage(days);
        answer = `Loyalty logged: ${loyaltyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = loyalty.weekAverage(loyalty.loadLoyalty(learningDir));
        answer = avg
          ? `Your 7-day loyalty average is ${avg.toFixed(1)}/10.`
          : 'No loyalty logged yet. Try "loyalty 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Devotion log (web v401).
    const devotionRequest = devotion.parseDevotionRequest(latestRequest);
    if (devotionRequest) {
      let answer;
      if (devotionRequest.action === 'log') {
        const days = devotion.logDevotion(learningDir, devotionRequest.score);
        const avg = devotion.weekAverage(days);
        answer = `Devotion logged: ${devotionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = devotion.weekAverage(devotion.loadDevotion(learningDir));
        answer = avg
          ? `Your 7-day devotion average is ${avg.toFixed(1)}/10.`
          : 'No devotion logged yet. Try "devotion 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Commitment log (web v402).
    const commitmentRequest = commitment.parseCommitmentRequest(latestRequest);
    if (commitmentRequest) {
      let answer;
      if (commitmentRequest.action === 'log') {
        const days = commitment.logCommitment(learningDir, commitmentRequest.score);
        const avg = commitment.weekAverage(days);
        answer = `Commitment logged: ${commitmentRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = commitment.weekAverage(commitment.loadCommitment(learningDir));
        answer = avg
          ? `Your 7-day commitment average is ${avg.toFixed(1)}/10.`
          : 'No commitment logged yet. Try "commitment 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Dedication log (web v403).
    const dedicationRequest = dedication.parseDedicationRequest(latestRequest);
    if (dedicationRequest) {
      let answer;
      if (dedicationRequest.action === 'log') {
        const days = dedication.logDedication(learningDir, dedicationRequest.score);
        const avg = dedication.weekAverage(days);
        answer = `Dedication logged: ${dedicationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = dedication.weekAverage(dedication.loadDedication(learningDir));
        answer = avg
          ? `Your 7-day dedication average is ${avg.toFixed(1)}/10.`
          : 'No dedication logged yet. Try "dedication 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sacrifice log (web v404).
    const sacrificeRequest = sacrifice.parseSacrificeRequest(latestRequest);
    if (sacrificeRequest) {
      let answer;
      if (sacrificeRequest.action === 'log') {
        const days = sacrifice.logSacrifice(learningDir, sacrificeRequest.score);
        const avg = sacrifice.weekAverage(days);
        answer = `Sacrifice logged: ${sacrificeRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sacrifice.weekAverage(sacrifice.loadSacrifice(learningDir));
        answer = avg
          ? `Your 7-day sacrifice average is ${avg.toFixed(1)}/10.`
          : 'No sacrifice logged yet. Try "sacrifice 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Service Score log (web v405).
    const service_scoreRequest = service_score.parseServiceScoreRequest(latestRequest);
    if (service_scoreRequest) {
      let answer;
      if (service_scoreRequest.action === 'log') {
        const days = service_score.logServiceScore(learningDir, service_scoreRequest.score);
        const avg = service_score.weekAverage(days);
        answer = `Service Score logged: ${service_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = service_score.weekAverage(service_score.loadServiceScore(learningDir));
        answer = avg
          ? `Your 7-day service score average is ${avg.toFixed(1)}/10.`
          : 'No service score logged yet. Try "service score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Stewardship log (web v406).
    const stewardshipRequest = stewardship.parseStewardshipRequest(latestRequest);
    if (stewardshipRequest) {
      let answer;
      if (stewardshipRequest.action === 'log') {
        const days = stewardship.logStewardship(learningDir, stewardshipRequest.score);
        const avg = stewardship.weekAverage(days);
        answer = `Stewardship logged: ${stewardshipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = stewardship.weekAverage(stewardship.loadStewardship(learningDir));
        answer = avg
          ? `Your 7-day stewardship average is ${avg.toFixed(1)}/10.`
          : 'No stewardship logged yet. Try "stewardship 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Craftsmanship log (web v407).
    const craftsmanshipRequest = craftsmanship.parseCraftsmanshipRequest(latestRequest);
    if (craftsmanshipRequest) {
      let answer;
      if (craftsmanshipRequest.action === 'log') {
        const days = craftsmanship.logCraftsmanship(learningDir, craftsmanshipRequest.score);
        const avg = craftsmanship.weekAverage(days);
        answer = `Craftsmanship logged: ${craftsmanshipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = craftsmanship.weekAverage(craftsmanship.loadCraftsmanship(learningDir));
        answer = avg
          ? `Your 7-day craftsmanship average is ${avg.toFixed(1)}/10.`
          : 'No craftsmanship logged yet. Try "craftsmanship 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Excellence log (web v408).
    const excellenceRequest = excellence.parseExcellenceRequest(latestRequest);
    if (excellenceRequest) {
      let answer;
      if (excellenceRequest.action === 'log') {
        const days = excellence.logExcellence(learningDir, excellenceRequest.score);
        const avg = excellence.weekAverage(days);
        answer = `Excellence logged: ${excellenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = excellence.weekAverage(excellence.loadExcellence(learningDir));
        answer = avg
          ? `Your 7-day excellence average is ${avg.toFixed(1)}/10.`
          : 'No excellence logged yet. Try "excellence 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mastery log (web v409).
    const masteryRequest = mastery.parseMasteryRequest(latestRequest);
    if (masteryRequest) {
      let answer;
      if (masteryRequest.action === 'log') {
        const days = mastery.logMastery(learningDir, masteryRequest.score);
        const avg = mastery.weekAverage(days);
        answer = `Mastery logged: ${masteryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mastery.weekAverage(mastery.loadMastery(learningDir));
        answer = avg
          ? `Your 7-day mastery average is ${avg.toFixed(1)}/10.`
          : 'No mastery logged yet. Try "mastery 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Skill Score log (web v410).
    const skill_scoreRequest = skill_score.parseSkillScoreRequest(latestRequest);
    if (skill_scoreRequest) {
      let answer;
      if (skill_scoreRequest.action === 'log') {
        const days = skill_score.logSkillScore(learningDir, skill_scoreRequest.score);
        const avg = skill_score.weekAverage(days);
        answer = `Skill Score logged: ${skill_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = skill_score.weekAverage(skill_score.loadSkillScore(learningDir));
        answer = avg
          ? `Your 7-day skill score average is ${avg.toFixed(1)}/10.`
          : 'No skill score logged yet. Try "skill score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Talent log (web v411).
    const talentRequest = talent.parseTalentRequest(latestRequest);
    if (talentRequest) {
      let answer;
      if (talentRequest.action === 'log') {
        const days = talent.logTalent(learningDir, talentRequest.score);
        const avg = talent.weekAverage(days);
        answer = `Talent logged: ${talentRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = talent.weekAverage(talent.loadTalent(learningDir));
        answer = avg
          ? `Your 7-day talent average is ${avg.toFixed(1)}/10.`
          : 'No talent logged yet. Try "talent 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Practice Score log (web v412).
    const practice_scoreRequest = practice_score.parsePracticeScoreRequest(latestRequest);
    if (practice_scoreRequest) {
      let answer;
      if (practice_scoreRequest.action === 'log') {
        const days = practice_score.logPracticeScore(learningDir, practice_scoreRequest.score);
        const avg = practice_score.weekAverage(days);
        answer = `Practice Score logged: ${practice_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = practice_score.weekAverage(practice_score.loadPracticeScore(learningDir));
        answer = avg
          ? `Your 7-day practice score average is ${avg.toFixed(1)}/10.`
          : 'No practice score logged yet. Try "practice score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Improvement log (web v413).
    const improvementRequest = improvement.parseImprovementRequest(latestRequest);
    if (improvementRequest) {
      let answer;
      if (improvementRequest.action === 'log') {
        const days = improvement.logImprovement(learningDir, improvementRequest.score);
        const avg = improvement.weekAverage(days);
        answer = `Improvement logged: ${improvementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = improvement.weekAverage(improvement.loadImprovement(learningDir));
        answer = avg
          ? `Your 7-day improvement average is ${avg.toFixed(1)}/10.`
          : 'No improvement logged yet. Try "improvement 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Growth log (web v414).
    const growthRequest = growth.parseGrowthRequest(latestRequest);
    if (growthRequest) {
      let answer;
      if (growthRequest.action === 'log') {
        const days = growth.logGrowth(learningDir, growthRequest.score);
        const avg = growth.weekAverage(days);
        answer = `Growth logged: ${growthRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = growth.weekAverage(growth.loadGrowth(learningDir));
        answer = avg
          ? `Your 7-day growth average is ${avg.toFixed(1)}/10.`
          : 'No growth logged yet. Try "growth 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Progress Score log (web v415).
    const progress_scoreRequest = progress_score.parseProgressScoreRequest(latestRequest);
    if (progress_scoreRequest) {
      let answer;
      if (progress_scoreRequest.action === 'log') {
        const days = progress_score.logProgressScore(learningDir, progress_scoreRequest.score);
        const avg = progress_score.weekAverage(days);
        answer = `Progress Score logged: ${progress_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = progress_score.weekAverage(progress_score.loadProgressScore(learningDir));
        answer = avg
          ? `Your 7-day progress score average is ${avg.toFixed(1)}/10.`
          : 'No progress score logged yet. Try "progress score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Achievement log (web v416).
    const achievementRequest = achievement.parseAchievementRequest(latestRequest);
    if (achievementRequest) {
      let answer;
      if (achievementRequest.action === 'log') {
        const days = achievement.logAchievement(learningDir, achievementRequest.score);
        const avg = achievement.weekAverage(days);
        answer = `Achievement logged: ${achievementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = achievement.weekAverage(achievement.loadAchievement(learningDir));
        answer = avg
          ? `Your 7-day achievement average is ${avg.toFixed(1)}/10.`
          : 'No achievement logged yet. Try "achievement 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Success Score log (web v417).
    const success_scoreRequest = success_score.parseSuccessScoreRequest(latestRequest);
    if (success_scoreRequest) {
      let answer;
      if (success_scoreRequest.action === 'log') {
        const days = success_score.logSuccessScore(learningDir, success_scoreRequest.score);
        const avg = success_score.weekAverage(days);
        answer = `Success Score logged: ${success_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = success_score.weekAverage(success_score.loadSuccessScore(learningDir));
        answer = avg
          ? `Your 7-day success score average is ${avg.toFixed(1)}/10.`
          : 'No success score logged yet. Try "success score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Win Score log (web v418).
    const win_scoreRequest = win_score.parseWinScoreRequest(latestRequest);
    if (win_scoreRequest) {
      let answer;
      if (win_scoreRequest.action === 'log') {
        const days = win_score.logWinScore(learningDir, win_scoreRequest.score);
        const avg = win_score.weekAverage(days);
        answer = `Win Score logged: ${win_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = win_score.weekAverage(win_score.loadWinScore(learningDir));
        answer = avg
          ? `Your 7-day win score average is ${avg.toFixed(1)}/10.`
          : 'No win score logged yet. Try "win score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Victory log (web v419).
    const victoryRequest = victory.parseVictoryRequest(latestRequest);
    if (victoryRequest) {
      let answer;
      if (victoryRequest.action === 'log') {
        const days = victory.logVictory(learningDir, victoryRequest.score);
        const avg = victory.weekAverage(days);
        answer = `Victory logged: ${victoryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = victory.weekAverage(victory.loadVictory(learningDir));
        answer = avg
          ? `Your 7-day victory average is ${avg.toFixed(1)}/10.`
          : 'No victory logged yet. Try "victory 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Triumph log (web v420).
    const triumphRequest = triumph.parseTriumphRequest(latestRequest);
    if (triumphRequest) {
      let answer;
      if (triumphRequest.action === 'log') {
        const days = triumph.logTriumph(learningDir, triumphRequest.score);
        const avg = triumph.weekAverage(days);
        answer = `Triumph logged: ${triumphRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = triumph.weekAverage(triumph.loadTriumph(learningDir));
        answer = avg
          ? `Your 7-day triumph average is ${avg.toFixed(1)}/10.`
          : 'No triumph logged yet. Try "triumph 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Glory log (web v421).
    const gloryRequest = glory.parseGloryRequest(latestRequest);
    if (gloryRequest) {
      let answer;
      if (gloryRequest.action === 'log') {
        const days = glory.logGlory(learningDir, gloryRequest.score);
        const avg = glory.weekAverage(days);
        answer = `Glory logged: ${gloryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = glory.weekAverage(glory.loadGlory(learningDir));
        answer = avg
          ? `Your 7-day glory average is ${avg.toFixed(1)}/10.`
          : 'No glory logged yet. Try "glory 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Pride log (web v422).
    const prideRequest = pride.parsePrideRequest(latestRequest);
    if (prideRequest) {
      let answer;
      if (prideRequest.action === 'log') {
        const days = pride.logPride(learningDir, prideRequest.score);
        const avg = pride.weekAverage(days);
        answer = `Pride logged: ${prideRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = pride.weekAverage(pride.loadPride(learningDir));
        answer = avg
          ? `Your 7-day pride average is ${avg.toFixed(1)}/10.`
          : 'No pride logged yet. Try "pride 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Recognition log (web v423).
    const recognitionRequest = recognition.parseRecognitionRequest(latestRequest);
    if (recognitionRequest) {
      let answer;
      if (recognitionRequest.action === 'log') {
        const days = recognition.logRecognition(learningDir, recognitionRequest.score);
        const avg = recognition.weekAverage(days);
        answer = `Recognition logged: ${recognitionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = recognition.weekAverage(recognition.loadRecognition(learningDir));
        answer = avg
          ? `Your 7-day recognition average is ${avg.toFixed(1)}/10.`
          : 'No recognition logged yet. Try "recognition 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Appreciation log (web v424).
    const appreciationRequest = appreciation.parseAppreciationRequest(latestRequest);
    if (appreciationRequest) {
      let answer;
      if (appreciationRequest.action === 'log') {
        const days = appreciation.logAppreciation(learningDir, appreciationRequest.score);
        const avg = appreciation.weekAverage(days);
        answer = `Appreciation logged: ${appreciationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = appreciation.weekAverage(appreciation.loadAppreciation(learningDir));
        answer = avg
          ? `Your 7-day appreciation average is ${avg.toFixed(1)}/10.`
          : 'No appreciation logged yet. Try "appreciation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Admiration log (web v425).
    const admirationRequest = admiration.parseAdmirationRequest(latestRequest);
    if (admirationRequest) {
      let answer;
      if (admirationRequest.action === 'log') {
        const days = admiration.logAdmiration(learningDir, admirationRequest.score);
        const avg = admiration.weekAverage(days);
        answer = `Admiration logged: ${admirationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = admiration.weekAverage(admiration.loadAdmiration(learningDir));
        answer = avg
          ? `Your 7-day admiration average is ${avg.toFixed(1)}/10.`
          : 'No admiration logged yet. Try "admiration 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Encouragement log (web v426).
    const encouragementRequest = encouragement.parseEncouragementRequest(latestRequest);
    if (encouragementRequest) {
      let answer;
      if (encouragementRequest.action === 'log') {
        const days = encouragement.logEncouragement(learningDir, encouragementRequest.score);
        const avg = encouragement.weekAverage(days);
        answer = `Encouragement logged: ${encouragementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = encouragement.weekAverage(encouragement.loadEncouragement(learningDir));
        answer = avg
          ? `Your 7-day encouragement average is ${avg.toFixed(1)}/10.`
          : 'No encouragement logged yet. Try "encouragement 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Support Score log (web v427).
    const support_scoreRequest = support_score.parseSupportScoreRequest(latestRequest);
    if (support_scoreRequest) {
      let answer;
      if (support_scoreRequest.action === 'log') {
        const days = support_score.logSupportScore(learningDir, support_scoreRequest.score);
        const avg = support_score.weekAverage(days);
        answer = `Support Score logged: ${support_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = support_score.weekAverage(support_score.loadSupportScore(learningDir));
        answer = avg
          ? `Your 7-day support score average is ${avg.toFixed(1)}/10.`
          : 'No support score logged yet. Try "support score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Care Score log (web v428).
    const care_scoreRequest = care_score.parseCareScoreRequest(latestRequest);
    if (care_scoreRequest) {
      let answer;
      if (care_scoreRequest.action === 'log') {
        const days = care_score.logCareScore(learningDir, care_scoreRequest.score);
        const avg = care_score.weekAverage(days);
        answer = `Care Score logged: ${care_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = care_score.weekAverage(care_score.loadCareScore(learningDir));
        answer = avg
          ? `Your 7-day care score average is ${avg.toFixed(1)}/10.`
          : 'No care score logged yet. Try "care score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nurture log (web v429).
    const nurtureRequest = nurture.parseNurtureRequest(latestRequest);
    if (nurtureRequest) {
      let answer;
      if (nurtureRequest.action === 'log') {
        const days = nurture.logNurture(learningDir, nurtureRequest.score);
        const avg = nurture.weekAverage(days);
        answer = `Nurture logged: ${nurtureRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nurture.weekAverage(nurture.loadNurture(learningDir));
        answer = avg
          ? `Your 7-day nurture average is ${avg.toFixed(1)}/10.`
          : 'No nurture logged yet. Try "nurture 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Tenderness log (web v430).
    const tendernessRequest = tenderness.parseTendernessRequest(latestRequest);
    if (tendernessRequest) {
      let answer;
      if (tendernessRequest.action === 'log') {
        const days = tenderness.logTenderness(learningDir, tendernessRequest.score);
        const avg = tenderness.weekAverage(days);
        answer = `Tenderness logged: ${tendernessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = tenderness.weekAverage(tenderness.loadTenderness(learningDir));
        answer = avg
          ? `Your 7-day tenderness average is ${avg.toFixed(1)}/10.`
          : 'No tenderness logged yet. Try "tenderness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Gentleness log (web v431).
    const gentlenessRequest = gentleness.parseGentlenessRequest(latestRequest);
    if (gentlenessRequest) {
      let answer;
      if (gentlenessRequest.action === 'log') {
        const days = gentleness.logGentleness(learningDir, gentlenessRequest.score);
        const avg = gentleness.weekAverage(days);
        answer = `Gentleness logged: ${gentlenessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = gentleness.weekAverage(gentleness.loadGentleness(learningDir));
        answer = avg
          ? `Your 7-day gentleness average is ${avg.toFixed(1)}/10.`
          : 'No gentleness logged yet. Try "gentleness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Softness log (web v432).
    const softnessRequest = softness.parseSoftnessRequest(latestRequest);
    if (softnessRequest) {
      let answer;
      if (softnessRequest.action === 'log') {
        const days = softness.logSoftness(learningDir, softnessRequest.score);
        const avg = softness.weekAverage(days);
        answer = `Softness logged: ${softnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = softness.weekAverage(softness.loadSoftness(learningDir));
        answer = avg
          ? `Your 7-day softness average is ${avg.toFixed(1)}/10.`
          : 'No softness logged yet. Try "softness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Affection log (web v433).
    const affectionRequest = affection.parseAffectionRequest(latestRequest);
    if (affectionRequest) {
      let answer;
      if (affectionRequest.action === 'log') {
        const days = affection.logAffection(learningDir, affectionRequest.score);
        const avg = affection.weekAverage(days);
        answer = `Affection logged: ${affectionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = affection.weekAverage(affection.loadAffection(learningDir));
        answer = avg
          ? `Your 7-day affection average is ${avg.toFixed(1)}/10.`
          : 'No affection logged yet. Try "affection 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fondness log (web v434).
    const fondnessRequest = fondness.parseFondnessRequest(latestRequest);
    if (fondnessRequest) {
      let answer;
      if (fondnessRequest.action === 'log') {
        const days = fondness.logFondness(learningDir, fondnessRequest.score);
        const avg = fondness.weekAverage(days);
        answer = `Fondness logged: ${fondnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fondness.weekAverage(fondness.loadFondness(learningDir));
        answer = avg
          ? `Your 7-day fondness average is ${avg.toFixed(1)}/10.`
          : 'No fondness logged yet. Try "fondness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Closeness log (web v435).
    const closenessRequest = closeness.parseClosenessRequest(latestRequest);
    if (closenessRequest) {
      let answer;
      if (closenessRequest.action === 'log') {
        const days = closeness.logCloseness(learningDir, closenessRequest.score);
        const avg = closeness.weekAverage(days);
        answer = `Closeness logged: ${closenessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = closeness.weekAverage(closeness.loadCloseness(learningDir));
        answer = avg
          ? `Your 7-day closeness average is ${avg.toFixed(1)}/10.`
          : 'No closeness logged yet. Try "closeness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Intimacy log (web v436).
    const intimacyRequest = intimacy.parseIntimacyRequest(latestRequest);
    if (intimacyRequest) {
      let answer;
      if (intimacyRequest.action === 'log') {
        const days = intimacy.logIntimacy(learningDir, intimacyRequest.score);
        const avg = intimacy.weekAverage(days);
        answer = `Intimacy logged: ${intimacyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = intimacy.weekAverage(intimacy.loadIntimacy(learningDir));
        answer = avg
          ? `Your 7-day intimacy average is ${avg.toFixed(1)}/10.`
          : 'No intimacy logged yet. Try "intimacy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Romance log (web v437).
    const romanceRequest = romance.parseRomanceRequest(latestRequest);
    if (romanceRequest) {
      let answer;
      if (romanceRequest.action === 'log') {
        const days = romance.logRomance(learningDir, romanceRequest.score);
        const avg = romance.weekAverage(days);
        answer = `Romance logged: ${romanceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = romance.weekAverage(romance.loadRomance(learningDir));
        answer = avg
          ? `Your 7-day romance average is ${avg.toFixed(1)}/10.`
          : 'No romance logged yet. Try "romance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Attraction log (web v438).
    const attractionRequest = attraction.parseAttractionRequest(latestRequest);
    if (attractionRequest) {
      let answer;
      if (attractionRequest.action === 'log') {
        const days = attraction.logAttraction(learningDir, attractionRequest.score);
        const avg = attraction.weekAverage(days);
        answer = `Attraction logged: ${attractionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = attraction.weekAverage(attraction.loadAttraction(learningDir));
        answer = avg
          ? `Your 7-day attraction average is ${avg.toFixed(1)}/10.`
          : 'No attraction logged yet. Try "attraction 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Chemistry log (web v439).
    const chemistryRequest = chemistry.parseChemistryRequest(latestRequest);
    if (chemistryRequest) {
      let answer;
      if (chemistryRequest.action === 'log') {
        const days = chemistry.logChemistry(learningDir, chemistryRequest.score);
        const avg = chemistry.weekAverage(days);
        answer = `Chemistry logged: ${chemistryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = chemistry.weekAverage(chemistry.loadChemistry(learningDir));
        answer = avg
          ? `Your 7-day chemistry average is ${avg.toFixed(1)}/10.`
          : 'No chemistry logged yet. Try "chemistry 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Spark Score log (web v440).
    const spark_scoreRequest = spark_score.parseSparkScoreRequest(latestRequest);
    if (spark_scoreRequest) {
      let answer;
      if (spark_scoreRequest.action === 'log') {
        const days = spark_score.logSparkScore(learningDir, spark_scoreRequest.score);
        const avg = spark_score.weekAverage(days);
        answer = `Spark Score logged: ${spark_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = spark_score.weekAverage(spark_score.loadSparkScore(learningDir));
        answer = avg
          ? `Your 7-day spark score average is ${avg.toFixed(1)}/10.`
          : 'No spark score logged yet. Try "spark score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Desire log (web v441).
    const desireRequest = desire.parseDesireRequest(latestRequest);
    if (desireRequest) {
      let answer;
      if (desireRequest.action === 'log') {
        const days = desire.logDesire(learningDir, desireRequest.score);
        const avg = desire.weekAverage(days);
        answer = `Desire logged: ${desireRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = desire.weekAverage(desire.loadDesire(learningDir));
        answer = avg
          ? `Your 7-day desire average is ${avg.toFixed(1)}/10.`
          : 'No desire logged yet. Try "desire 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Longing log (web v442).
    const longingRequest = longing.parseLongingRequest(latestRequest);
    if (longingRequest) {
      let answer;
      if (longingRequest.action === 'log') {
        const days = longing.logLonging(learningDir, longingRequest.score);
        const avg = longing.weekAverage(days);
        answer = `Longing logged: ${longingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = longing.weekAverage(longing.loadLonging(learningDir));
        answer = avg
          ? `Your 7-day longing average is ${avg.toFixed(1)}/10.`
          : 'No longing logged yet. Try "longing 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Yearning log (web v443).
    const yearningRequest = yearning.parseYearningRequest(latestRequest);
    if (yearningRequest) {
      let answer;
      if (yearningRequest.action === 'log') {
        const days = yearning.logYearning(learningDir, yearningRequest.score);
        const avg = yearning.weekAverage(days);
        answer = `Yearning logged: ${yearningRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = yearning.weekAverage(yearning.loadYearning(learningDir));
        answer = avg
          ? `Your 7-day yearning average is ${avg.toFixed(1)}/10.`
          : 'No yearning logged yet. Try "yearning 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nostalgia log (web v444).
    const nostalgiaRequest = nostalgia.parseNostalgiaRequest(latestRequest);
    if (nostalgiaRequest) {
      let answer;
      if (nostalgiaRequest.action === 'log') {
        const days = nostalgia.logNostalgia(learningDir, nostalgiaRequest.score);
        const avg = nostalgia.weekAverage(days);
        answer = `Nostalgia logged: ${nostalgiaRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nostalgia.weekAverage(nostalgia.loadNostalgia(learningDir));
        answer = avg
          ? `Your 7-day nostalgia average is ${avg.toFixed(1)}/10.`
          : 'No nostalgia logged yet. Try "nostalgia 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Homesickness log (web v445).
    const homesicknessRequest = homesickness.parseHomesicknessRequest(latestRequest);
    if (homesicknessRequest) {
      let answer;
      if (homesicknessRequest.action === 'log') {
        const days = homesickness.logHomesickness(learningDir, homesicknessRequest.score);
        const avg = homesickness.weekAverage(days);
        answer = `Homesickness logged: ${homesicknessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = homesickness.weekAverage(homesickness.loadHomesickness(learningDir));
        answer = avg
          ? `Your 7-day homesickness average is ${avg.toFixed(1)}/10.`
          : 'No homesickness logged yet. Try "homesickness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Loneliness log (web v446).
    const lonelinessRequest = loneliness.parseLonelinessRequest(latestRequest);
    if (lonelinessRequest) {
      let answer;
      if (lonelinessRequest.action === 'log') {
        const days = loneliness.logLoneliness(learningDir, lonelinessRequest.score);
        const avg = loneliness.weekAverage(days);
        answer = `Loneliness logged: ${lonelinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = loneliness.weekAverage(loneliness.loadLoneliness(learningDir));
        answer = avg
          ? `Your 7-day loneliness average is ${avg.toFixed(1)}/10.`
          : 'No loneliness logged yet. Try "loneliness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Boredom log (web v447).
    const boredomRequest = boredom.parseBoredomRequest(latestRequest);
    if (boredomRequest) {
      let answer;
      if (boredomRequest.action === 'log') {
        const days = boredom.logBoredom(learningDir, boredomRequest.score);
        const avg = boredom.weekAverage(days);
        answer = `Boredom logged: ${boredomRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = boredom.weekAverage(boredom.loadBoredom(learningDir));
        answer = avg
          ? `Your 7-day boredom average is ${avg.toFixed(1)}/10.`
          : 'No boredom logged yet. Try "boredom 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Tiredness log (web v448).
    const tirednessRequest = tiredness.parseTirednessRequest(latestRequest);
    if (tirednessRequest) {
      let answer;
      if (tirednessRequest.action === 'log') {
        const days = tiredness.logTiredness(learningDir, tirednessRequest.score);
        const avg = tiredness.weekAverage(days);
        answer = `Tiredness logged: ${tirednessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = tiredness.weekAverage(tiredness.loadTiredness(learningDir));
        answer = avg
          ? `Your 7-day tiredness average is ${avg.toFixed(1)}/10.`
          : 'No tiredness logged yet. Try "tiredness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fatigue log (web v449).
    const fatigueRequest = fatigue.parseFatigueRequest(latestRequest);
    if (fatigueRequest) {
      let answer;
      if (fatigueRequest.action === 'log') {
        const days = fatigue.logFatigue(learningDir, fatigueRequest.score);
        const avg = fatigue.weekAverage(days);
        answer = `Fatigue logged: ${fatigueRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fatigue.weekAverage(fatigue.loadFatigue(learningDir));
        answer = avg
          ? `Your 7-day fatigue average is ${avg.toFixed(1)}/10.`
          : 'No fatigue logged yet. Try "fatigue 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sleepiness log (web v450).
    const sleepinessRequest = sleepiness.parseSleepinessRequest(latestRequest);
    if (sleepinessRequest) {
      let answer;
      if (sleepinessRequest.action === 'log') {
        const days = sleepiness.logSleepiness(learningDir, sleepinessRequest.score);
        const avg = sleepiness.weekAverage(days);
        answer = `Sleepiness logged: ${sleepinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sleepiness.weekAverage(sleepiness.loadSleepiness(learningDir));
        answer = avg
          ? `Your 7-day sleepiness average is ${avg.toFixed(1)}/10.`
          : 'No sleepiness logged yet. Try "sleepiness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Alertness log (web v451).
    const alertnessRequest = alertness.parseAlertnessRequest(latestRequest);
    if (alertnessRequest) {
      let answer;
      if (alertnessRequest.action === 'log') {
        const days = alertness.logAlertness(learningDir, alertnessRequest.score);
        const avg = alertness.weekAverage(days);
        answer = `Alertness logged: ${alertnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = alertness.weekAverage(alertness.loadAlertness(learningDir));
        answer = avg
          ? `Your 7-day alertness average is ${avg.toFixed(1)}/10.`
          : 'No alertness logged yet. Try "alertness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wakefulness log (web v452).
    const wakefulnessRequest = wakefulness.parseWakefulnessRequest(latestRequest);
    if (wakefulnessRequest) {
      let answer;
      if (wakefulnessRequest.action === 'log') {
        const days = wakefulness.logWakefulness(learningDir, wakefulnessRequest.score);
        const avg = wakefulness.weekAverage(days);
        answer = `Wakefulness logged: ${wakefulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wakefulness.weekAverage(wakefulness.loadWakefulness(learningDir));
        answer = avg
          ? `Your 7-day wakefulness average is ${avg.toFixed(1)}/10.`
          : 'No wakefulness logged yet. Try "wakefulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sharpness log (web v453).
    const sharpnessRequest = sharpness.parseSharpnessRequest(latestRequest);
    if (sharpnessRequest) {
      let answer;
      if (sharpnessRequest.action === 'log') {
        const days = sharpness.logSharpness(learningDir, sharpnessRequest.score);
        const avg = sharpness.weekAverage(days);
        answer = `Sharpness logged: ${sharpnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sharpness.weekAverage(sharpness.loadSharpness(learningDir));
        answer = avg
          ? `Your 7-day sharpness average is ${avg.toFixed(1)}/10.`
          : 'No sharpness logged yet. Try "sharpness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Lucidity log (web v454).
    const lucidityRequest = lucidity.parseLucidityRequest(latestRequest);
    if (lucidityRequest) {
      let answer;
      if (lucidityRequest.action === 'log') {
        const days = lucidity.logLucidity(learningDir, lucidityRequest.score);
        const avg = lucidity.weekAverage(days);
        answer = `Lucidity logged: ${lucidityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = lucidity.weekAverage(lucidity.loadLucidity(learningDir));
        answer = avg
          ? `Your 7-day lucidity average is ${avg.toFixed(1)}/10.`
          : 'No lucidity logged yet. Try "lucidity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Memory Score log (web v455).
    const memory_scoreRequest = memory_score.parseMemoryScoreRequest(latestRequest);
    if (memory_scoreRequest) {
      let answer;
      if (memory_scoreRequest.action === 'log') {
        const days = memory_score.logMemoryScore(learningDir, memory_scoreRequest.score);
        const avg = memory_score.weekAverage(days);
        answer = `Memory Score logged: ${memory_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = memory_score.weekAverage(memory_score.loadMemoryScore(learningDir));
        answer = avg
          ? `Your 7-day memory score average is ${avg.toFixed(1)}/10.`
          : 'No memory score logged yet. Try "memory score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Recall log (web v456).
    const recallRequest = recallLog.parseRecallRequest(latestRequest);
    if (recallRequest) {
      let answer;
      if (recallRequest.action === 'log') {
        const days = recallLog.logRecall(learningDir, recallRequest.score);
        const avg = recallLog.weekAverage(days);
        answer = `Recall logged: ${recallRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = recallLog.weekAverage(recallLog.loadRecall(learningDir));
        answer = avg
          ? `Your 7-day recall average is ${avg.toFixed(1)}/10.`
          : 'No recall logged yet. Try "recall 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Attention Score log (web v458).
    const attention_scoreRequest = attention_score.parseAttentionScoreRequest(latestRequest);
    if (attention_scoreRequest) {
      let answer;
      if (attention_scoreRequest.action === 'log') {
        const days = attention_score.logAttentionScore(learningDir, attention_scoreRequest.score);
        const avg = attention_score.weekAverage(days);
        answer = `Attention Score logged: ${attention_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = attention_score.weekAverage(attention_score.loadAttentionScore(learningDir));
        answer = avg
          ? `Your 7-day attention score average is ${avg.toFixed(1)}/10.`
          : 'No attention score logged yet. Try "attention score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Concentration log (web v459).
    const concentrationRequest = concentration.parseConcentrationRequest(latestRequest);
    if (concentrationRequest) {
      let answer;
      if (concentrationRequest.action === 'log') {
        const days = concentration.logConcentration(learningDir, concentrationRequest.score);
        const avg = concentration.weekAverage(days);
        answer = `Concentration logged: ${concentrationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = concentration.weekAverage(concentration.loadConcentration(learningDir));
        answer = avg
          ? `Your 7-day concentration average is ${avg.toFixed(1)}/10.`
          : 'No concentration logged yet. Try "concentration 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Comprehension log (web v460).
    const comprehensionRequest = comprehension.parseComprehensionRequest(latestRequest);
    if (comprehensionRequest) {
      let answer;
      if (comprehensionRequest.action === 'log') {
        const days = comprehension.logComprehension(learningDir, comprehensionRequest.score);
        const avg = comprehension.weekAverage(days);
        answer = `Comprehension logged: ${comprehensionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = comprehension.weekAverage(comprehension.loadComprehension(learningDir));
        answer = avg
          ? `Your 7-day comprehension average is ${avg.toFixed(1)}/10.`
          : 'No comprehension logged yet. Try "comprehension 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reasoning log (web v461).
    const reasoningRequest = reasoning.parseReasoningRequest(latestRequest);
    if (reasoningRequest) {
      let answer;
      if (reasoningRequest.action === 'log') {
        const days = reasoning.logReasoning(learningDir, reasoningRequest.score);
        const avg = reasoning.weekAverage(days);
        answer = `Reasoning logged: ${reasoningRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = reasoning.weekAverage(reasoning.loadReasoning(learningDir));
        answer = avg
          ? `Your 7-day reasoning average is ${avg.toFixed(1)}/10.`
          : 'No reasoning logged yet. Try "reasoning 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Logic log (web v462).
    const logicRequest = logic.parseLogicRequest(latestRequest);
    if (logicRequest) {
      let answer;
      if (logicRequest.action === 'log') {
        const days = logic.logLogic(learningDir, logicRequest.score);
        const avg = logic.weekAverage(days);
        answer = `Logic logged: ${logicRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = logic.weekAverage(logic.loadLogic(learningDir));
        answer = avg
          ? `Your 7-day logic average is ${avg.toFixed(1)}/10.`
          : 'No logic logged yet. Try "logic 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Analysis log (web v463).
    const analysisRequest = analysis.parseAnalysisRequest(latestRequest);
    if (analysisRequest) {
      let answer;
      if (analysisRequest.action === 'log') {
        const days = analysis.logAnalysis(learningDir, analysisRequest.score);
        const avg = analysis.weekAverage(days);
        answer = `Analysis logged: ${analysisRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = analysis.weekAverage(analysis.loadAnalysis(learningDir));
        answer = avg
          ? `Your 7-day analysis average is ${avg.toFixed(1)}/10.`
          : 'No analysis logged yet. Try "analysis 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Judgement log (web v464).
    const judgementRequest = judgement.parseJudgementRequest(latestRequest);
    if (judgementRequest) {
      let answer;
      if (judgementRequest.action === 'log') {
        const days = judgement.logJudgement(learningDir, judgementRequest.score);
        const avg = judgement.weekAverage(days);
        answer = `Judgement logged: ${judgementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = judgement.weekAverage(judgement.loadJudgement(learningDir));
        answer = avg
          ? `Your 7-day judgement average is ${avg.toFixed(1)}/10.`
          : 'No judgement logged yet. Try "judgement 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Decision Score log (web v465).
    const decision_scoreRequest = decision_score.parseDecisionScoreRequest(latestRequest);
    if (decision_scoreRequest) {
      let answer;
      if (decision_scoreRequest.action === 'log') {
        const days = decision_score.logDecisionScore(learningDir, decision_scoreRequest.score);
        const avg = decision_score.weekAverage(days);
        answer = `Decision Score logged: ${decision_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = decision_score.weekAverage(decision_score.loadDecisionScore(learningDir));
        answer = avg
          ? `Your 7-day decision score average is ${avg.toFixed(1)}/10.`
          : 'No decision score logged yet. Try "decision score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Planning log (web v466).
    const planningRequest = planning.parsePlanningRequest(latestRequest);
    if (planningRequest) {
      let answer;
      if (planningRequest.action === 'log') {
        const days = planning.logPlanning(learningDir, planningRequest.score);
        const avg = planning.weekAverage(days);
        answer = `Planning logged: ${planningRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = planning.weekAverage(planning.loadPlanning(learningDir));
        answer = avg
          ? `Your 7-day planning average is ${avg.toFixed(1)}/10.`
          : 'No planning logged yet. Try "planning 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Strategy log (web v467).
    const strategyRequest = strategy.parseStrategyRequest(latestRequest);
    if (strategyRequest) {
      let answer;
      if (strategyRequest.action === 'log') {
        const days = strategy.logStrategy(learningDir, strategyRequest.score);
        const avg = strategy.weekAverage(days);
        answer = `Strategy logged: ${strategyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = strategy.weekAverage(strategy.loadStrategy(learningDir));
        answer = avg
          ? `Your 7-day strategy average is ${avg.toFixed(1)}/10.`
          : 'No strategy logged yet. Try "strategy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Foresight log (web v468).
    const foresightRequest = foresight.parseForesightRequest(latestRequest);
    if (foresightRequest) {
      let answer;
      if (foresightRequest.action === 'log') {
        const days = foresight.logForesight(learningDir, foresightRequest.score);
        const avg = foresight.weekAverage(days);
        answer = `Foresight logged: ${foresightRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = foresight.weekAverage(foresight.loadForesight(learningDir));
        answer = avg
          ? `Your 7-day foresight average is ${avg.toFixed(1)}/10.`
          : 'No foresight logged yet. Try "foresight 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Insight log (web v469).
    const insightRequest = insight.parseInsightRequest(latestRequest);
    if (insightRequest) {
      let answer;
      if (insightRequest.action === 'log') {
        const days = insight.logInsight(learningDir, insightRequest.score);
        const avg = insight.weekAverage(days);
        answer = `Insight logged: ${insightRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = insight.weekAverage(insight.loadInsight(learningDir));
        answer = avg
          ? `Your 7-day insight average is ${avg.toFixed(1)}/10.`
          : 'No insight logged yet. Try "insight 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Intuition log (web v470).
    const intuitionRequest = intuition.parseIntuitionRequest(latestRequest);
    if (intuitionRequest) {
      let answer;
      if (intuitionRequest.action === 'log') {
        const days = intuition.logIntuition(learningDir, intuitionRequest.score);
        const avg = intuition.weekAverage(days);
        answer = `Intuition logged: ${intuitionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = intuition.weekAverage(intuition.loadIntuition(learningDir));
        answer = avg
          ? `Your 7-day intuition average is ${avg.toFixed(1)}/10.`
          : 'No intuition logged yet. Try "intuition 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Instinct log (web v471).
    const instinctRequest = instinct.parseInstinctRequest(latestRequest);
    if (instinctRequest) {
      let answer;
      if (instinctRequest.action === 'log') {
        const days = instinct.logInstinct(learningDir, instinctRequest.score);
        const avg = instinct.weekAverage(days);
        answer = `Instinct logged: ${instinctRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = instinct.weekAverage(instinct.loadInstinct(learningDir));
        answer = avg
          ? `Your 7-day instinct average is ${avg.toFixed(1)}/10.`
          : 'No instinct logged yet. Try "instinct 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Perception log (web v472).
    const perceptionRequest = perception.parsePerceptionRequest(latestRequest);
    if (perceptionRequest) {
      let answer;
      if (perceptionRequest.action === 'log') {
        const days = perception.logPerception(learningDir, perceptionRequest.score);
        const avg = perception.weekAverage(days);
        answer = `Perception logged: ${perceptionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = perception.weekAverage(perception.loadPerception(learningDir));
        answer = avg
          ? `Your 7-day perception average is ${avg.toFixed(1)}/10.`
          : 'No perception logged yet. Try "perception 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Awareness Score log (web v473).
    const awareness_scoreRequest = awareness_score.parseAwarenessScoreRequest(latestRequest);
    if (awareness_scoreRequest) {
      let answer;
      if (awareness_scoreRequest.action === 'log') {
        const days = awareness_score.logAwarenessScore(learningDir, awareness_scoreRequest.score);
        const avg = awareness_score.weekAverage(days);
        answer = `Awareness Score logged: ${awareness_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = awareness_score.weekAverage(awareness_score.loadAwarenessScore(learningDir));
        answer = avg
          ? `Your 7-day awareness score average is ${avg.toFixed(1)}/10.`
          : 'No awareness score logged yet. Try "awareness score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Observation log (web v474).
    const observationRequest = observation.parseObservationRequest(latestRequest);
    if (observationRequest) {
      let answer;
      if (observationRequest.action === 'log') {
        const days = observation.logObservation(learningDir, observationRequest.score);
        const avg = observation.weekAverage(days);
        answer = `Observation logged: ${observationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = observation.weekAverage(observation.loadObservation(learningDir));
        answer = avg
          ? `Your 7-day observation average is ${avg.toFixed(1)}/10.`
          : 'No observation logged yet. Try "observation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reflection log (web v475).
    const reflectionRequest = reflection.parseReflectionRequest(latestRequest);
    if (reflectionRequest) {
      let answer;
      if (reflectionRequest.action === 'log') {
        const days = reflection.logReflection(learningDir, reflectionRequest.score);
        const avg = reflection.weekAverage(days);
        answer = `Reflection logged: ${reflectionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = reflection.weekAverage(reflection.loadReflection(learningDir));
        answer = avg
          ? `Your 7-day reflection average is ${avg.toFixed(1)}/10.`
          : 'No reflection logged yet. Try "reflection 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Contemplation log (web v476).
    const contemplationRequest = contemplation.parseContemplationRequest(latestRequest);
    if (contemplationRequest) {
      let answer;
      if (contemplationRequest.action === 'log') {
        const days = contemplation.logContemplation(learningDir, contemplationRequest.score);
        const avg = contemplation.weekAverage(days);
        answer = `Contemplation logged: ${contemplationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = contemplation.weekAverage(contemplation.loadContemplation(learningDir));
        answer = avg
          ? `Your 7-day contemplation average is ${avg.toFixed(1)}/10.`
          : 'No contemplation logged yet. Try "contemplation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Meditation Score log (web v477).
    const meditation_scoreRequest = meditation_score.parseMeditationScoreRequest(latestRequest);
    if (meditation_scoreRequest) {
      let answer;
      if (meditation_scoreRequest.action === 'log') {
        const days = meditation_score.logMeditationScore(learningDir, meditation_scoreRequest.score);
        const avg = meditation_score.weekAverage(days);
        answer = `Meditation Score logged: ${meditation_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = meditation_score.weekAverage(meditation_score.loadMeditationScore(learningDir));
        answer = avg
          ? `Your 7-day meditation score average is ${avg.toFixed(1)}/10.`
          : 'No meditation score logged yet. Try "meditation score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Prayer Score log (web v478).
    const prayer_scoreRequest = prayer_score.parsePrayerScoreRequest(latestRequest);
    if (prayer_scoreRequest) {
      let answer;
      if (prayer_scoreRequest.action === 'log') {
        const days = prayer_score.logPrayerScore(learningDir, prayer_scoreRequest.score);
        const avg = prayer_score.weekAverage(days);
        answer = `Prayer Score logged: ${prayer_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = prayer_score.weekAverage(prayer_score.loadPrayerScore(learningDir));
        answer = avg
          ? `Your 7-day prayer score average is ${avg.toFixed(1)}/10.`
          : 'No prayer score logged yet. Try "prayer score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Spirituality log (web v479).
    const spiritualityRequest = spirituality.parseSpiritualityRequest(latestRequest);
    if (spiritualityRequest) {
      let answer;
      if (spiritualityRequest.action === 'log') {
        const days = spirituality.logSpirituality(learningDir, spiritualityRequest.score);
        const avg = spirituality.weekAverage(days);
        answer = `Spirituality logged: ${spiritualityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = spirituality.weekAverage(spirituality.loadSpirituality(learningDir));
        answer = avg
          ? `Your 7-day spirituality average is ${avg.toFixed(1)}/10.`
          : 'No spirituality logged yet. Try "spirituality 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reverence log (web v480).
    const reverenceRequest = reverence.parseReverenceRequest(latestRequest);
    if (reverenceRequest) {
      let answer;
      if (reverenceRequest.action === 'log') {
        const days = reverence.logReverence(learningDir, reverenceRequest.score);
        const avg = reverence.weekAverage(days);
        answer = `Reverence logged: ${reverenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = reverence.weekAverage(reverence.loadReverence(learningDir));
        answer = avg
          ? `Your 7-day reverence average is ${avg.toFixed(1)}/10.`
          : 'No reverence logged yet. Try "reverence 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sacredness log (web v481).
    const sacrednessRequest = sacredness.parseSacrednessRequest(latestRequest);
    if (sacrednessRequest) {
      let answer;
      if (sacrednessRequest.action === 'log') {
        const days = sacredness.logSacredness(learningDir, sacrednessRequest.score);
        const avg = sacredness.weekAverage(days);
        answer = `Sacredness logged: ${sacrednessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sacredness.weekAverage(sacredness.loadSacredness(learningDir));
        answer = avg
          ? `Your 7-day sacredness average is ${avg.toFixed(1)}/10.`
          : 'No sacredness logged yet. Try "sacredness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Blessedness log (web v482).
    const blessednessRequest = blessedness.parseBlessednessRequest(latestRequest);
    if (blessednessRequest) {
      let answer;
      if (blessednessRequest.action === 'log') {
        const days = blessedness.logBlessedness(learningDir, blessednessRequest.score);
        const avg = blessedness.weekAverage(days);
        answer = `Blessedness logged: ${blessednessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = blessedness.weekAverage(blessedness.loadBlessedness(learningDir));
        answer = avg
          ? `Your 7-day blessedness average is ${avg.toFixed(1)}/10.`
          : 'No blessedness logged yet. Try "blessedness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Holiness log (web v483).
    const holinessRequest = holiness.parseHolinessRequest(latestRequest);
    if (holinessRequest) {
      let answer;
      if (holinessRequest.action === 'log') {
        const days = holiness.logHoliness(learningDir, holinessRequest.score);
        const avg = holiness.weekAverage(days);
        answer = `Holiness logged: ${holinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = holiness.weekAverage(holiness.loadHoliness(learningDir));
        answer = avg
          ? `Your 7-day holiness average is ${avg.toFixed(1)}/10.`
          : 'No holiness logged yet. Try "holiness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Purity log (web v484).
    const purityRequest = purity.parsePurityRequest(latestRequest);
    if (purityRequest) {
      let answer;
      if (purityRequest.action === 'log') {
        const days = purity.logPurity(learningDir, purityRequest.score);
        const avg = purity.weekAverage(days);
        answer = `Purity logged: ${purityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = purity.weekAverage(purity.loadPurity(learningDir));
        answer = avg
          ? `Your 7-day purity average is ${avg.toFixed(1)}/10.`
          : 'No purity logged yet. Try "purity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Innocence log (web v485).
    const innocenceRequest = innocence.parseInnocenceRequest(latestRequest);
    if (innocenceRequest) {
      let answer;
      if (innocenceRequest.action === 'log') {
        const days = innocence.logInnocence(learningDir, innocenceRequest.score);
        const avg = innocence.weekAverage(days);
        answer = `Innocence logged: ${innocenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = innocence.weekAverage(innocence.loadInnocence(learningDir));
        answer = avg
          ? `Your 7-day innocence average is ${avg.toFixed(1)}/10.`
          : 'No innocence logged yet. Try "innocence 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Virtue log (web v486).
    const virtueRequest = virtue.parseVirtueRequest(latestRequest);
    if (virtueRequest) {
      let answer;
      if (virtueRequest.action === 'log') {
        const days = virtue.logVirtue(learningDir, virtueRequest.score);
        const avg = virtue.weekAverage(days);
        answer = `Virtue logged: ${virtueRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = virtue.weekAverage(virtue.loadVirtue(learningDir));
        answer = avg
          ? `Your 7-day virtue average is ${avg.toFixed(1)}/10.`
          : 'No virtue logged yet. Try "virtue 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Goodness log (web v487).
    const goodnessRequest = goodness.parseGoodnessRequest(latestRequest);
    if (goodnessRequest) {
      let answer;
      if (goodnessRequest.action === 'log') {
        const days = goodness.logGoodness(learningDir, goodnessRequest.score);
        const avg = goodness.weekAverage(days);
        answer = `Goodness logged: ${goodnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = goodness.weekAverage(goodness.loadGoodness(learningDir));
        answer = avg
          ? `Your 7-day goodness average is ${avg.toFixed(1)}/10.`
          : 'No goodness logged yet. Try "goodness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Righteousness log (web v488).
    const righteousnessRequest = righteousness.parseRighteousnessRequest(latestRequest);
    if (righteousnessRequest) {
      let answer;
      if (righteousnessRequest.action === 'log') {
        const days = righteousness.logRighteousness(learningDir, righteousnessRequest.score);
        const avg = righteousness.weekAverage(days);
        answer = `Righteousness logged: ${righteousnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = righteousness.weekAverage(righteousness.loadRighteousness(learningDir));
        answer = avg
          ? `Your 7-day righteousness average is ${avg.toFixed(1)}/10.`
          : 'No righteousness logged yet. Try "righteousness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Morality log (web v489).
    const moralityRequest = morality.parseMoralityRequest(latestRequest);
    if (moralityRequest) {
      let answer;
      if (moralityRequest.action === 'log') {
        const days = morality.logMorality(learningDir, moralityRequest.score);
        const avg = morality.weekAverage(days);
        answer = `Morality logged: ${moralityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = morality.weekAverage(morality.loadMorality(learningDir));
        answer = avg
          ? `Your 7-day morality average is ${avg.toFixed(1)}/10.`
          : 'No morality logged yet. Try "morality 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ethics log (web v490).
    const ethicsRequest = ethics.parseEthicsRequest(latestRequest);
    if (ethicsRequest) {
      let answer;
      if (ethicsRequest.action === 'log') {
        const days = ethics.logEthics(learningDir, ethicsRequest.score);
        const avg = ethics.weekAverage(days);
        answer = `Ethics logged: ${ethicsRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ethics.weekAverage(ethics.loadEthics(learningDir));
        answer = avg
          ? `Your 7-day ethics average is ${avg.toFixed(1)}/10.`
          : 'No ethics logged yet. Try "ethics 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Conscience log (web v491).
    const conscienceRequest = conscience.parseConscienceRequest(latestRequest);
    if (conscienceRequest) {
      let answer;
      if (conscienceRequest.action === 'log') {
        const days = conscience.logConscience(learningDir, conscienceRequest.score);
        const avg = conscience.weekAverage(days);
        answer = `Conscience logged: ${conscienceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = conscience.weekAverage(conscience.loadConscience(learningDir));
        answer = avg
          ? `Your 7-day conscience average is ${avg.toFixed(1)}/10.`
          : 'No conscience logged yet. Try "conscience 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Character Score log (web v492).
    const character_scoreRequest = character_score.parseCharacterScoreRequest(latestRequest);
    if (character_scoreRequest) {
      let answer;
      if (character_scoreRequest.action === 'log') {
        const days = character_score.logCharacterScore(learningDir, character_scoreRequest.score);
        const avg = character_score.weekAverage(days);
        answer = `Character Score logged: ${character_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = character_score.weekAverage(character_score.loadCharacterScore(learningDir));
        answer = avg
          ? `Your 7-day character score average is ${avg.toFixed(1)}/10.`
          : 'No character score logged yet. Try "character score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nobility log (web v493).
    const nobilityRequest = nobility.parseNobilityRequest(latestRequest);
    if (nobilityRequest) {
      let answer;
      if (nobilityRequest.action === 'log') {
        const days = nobility.logNobility(learningDir, nobilityRequest.score);
        const avg = nobility.weekAverage(days);
        answer = `Nobility logged: ${nobilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nobility.weekAverage(nobility.loadNobility(learningDir));
        answer = avg
          ? `Your 7-day nobility average is ${avg.toFixed(1)}/10.`
          : 'No nobility logged yet. Try "nobility 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Gallantry log (web v494).
    const gallantryRequest = gallantry.parseGallantryRequest(latestRequest);
    if (gallantryRequest) {
      let answer;
      if (gallantryRequest.action === 'log') {
        const days = gallantry.logGallantry(learningDir, gallantryRequest.score);
        const avg = gallantry.weekAverage(days);
        answer = `Gallantry logged: ${gallantryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = gallantry.weekAverage(gallantry.loadGallantry(learningDir));
        answer = avg
          ? `Your 7-day gallantry average is ${avg.toFixed(1)}/10.`
          : 'No gallantry logged yet. Try "gallantry 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Chivalry log (web v495).
    const chivalryRequest = chivalry.parseChivalryRequest(latestRequest);
    if (chivalryRequest) {
      let answer;
      if (chivalryRequest.action === 'log') {
        const days = chivalry.logChivalry(learningDir, chivalryRequest.score);
        const avg = chivalry.weekAverage(days);
        answer = `Chivalry logged: ${chivalryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = chivalry.weekAverage(chivalry.loadChivalry(learningDir));
        answer = avg
          ? `Your 7-day chivalry average is ${avg.toFixed(1)}/10.`
          : 'No chivalry logged yet. Try "chivalry 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Valour log (web v496).
    const valourRequest = valour.parseValourRequest(latestRequest);
    if (valourRequest) {
      let answer;
      if (valourRequest.action === 'log') {
        const days = valour.logValour(learningDir, valourRequest.score);
        const avg = valour.weekAverage(days);
        answer = `Valour logged: ${valourRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = valour.weekAverage(valour.loadValour(learningDir));
        answer = avg
          ? `Your 7-day valour average is ${avg.toFixed(1)}/10.`
          : 'No valour logged yet. Try "valour 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Bravery log (web v497).
    const braveryRequest = bravery.parseBraveryRequest(latestRequest);
    if (braveryRequest) {
      let answer;
      if (braveryRequest.action === 'log') {
        const days = bravery.logBravery(learningDir, braveryRequest.score);
        const avg = bravery.weekAverage(days);
        answer = `Bravery logged: ${braveryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = bravery.weekAverage(bravery.loadBravery(learningDir));
        answer = avg
          ? `Your 7-day bravery average is ${avg.toFixed(1)}/10.`
          : 'No bravery logged yet. Try "bravery 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Heroism log (web v498).
    const heroismRequest = heroism.parseHeroismRequest(latestRequest);
    if (heroismRequest) {
      let answer;
      if (heroismRequest.action === 'log') {
        const days = heroism.logHeroism(learningDir, heroismRequest.score);
        const avg = heroism.weekAverage(days);
        answer = `Heroism logged: ${heroismRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = heroism.weekAverage(heroism.loadHeroism(learningDir));
        answer = avg
          ? `Your 7-day heroism average is ${avg.toFixed(1)}/10.`
          : 'No heroism logged yet. Try "heroism 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fearlessness log (web v499).
    const fearlessnessRequest = fearlessness.parseFearlessnessRequest(latestRequest);
    if (fearlessnessRequest) {
      let answer;
      if (fearlessnessRequest.action === 'log') {
        const days = fearlessness.logFearlessness(learningDir, fearlessnessRequest.score);
        const avg = fearlessness.weekAverage(days);
        answer = `Fearlessness logged: ${fearlessnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fearlessness.weekAverage(fearlessness.loadFearlessness(learningDir));
        answer = avg
          ? `Your 7-day fearlessness average is ${avg.toFixed(1)}/10.`
          : 'No fearlessness logged yet. Try "fearlessness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Boldness log (web v500).
    const boldnessRequest = boldness.parseBoldnessRequest(latestRequest);
    if (boldnessRequest) {
      let answer;
      if (boldnessRequest.action === 'log') {
        const days = boldness.logBoldness(learningDir, boldnessRequest.score);
        const avg = boldness.weekAverage(days);
        answer = `Boldness logged: ${boldnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = boldness.weekAverage(boldness.loadBoldness(learningDir));
        answer = avg
          ? `Your 7-day boldness average is ${avg.toFixed(1)}/10.`
          : 'No boldness logged yet. Try "boldness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Daring log (web v501).
    const daringRequest = daring.parseDaringRequest(latestRequest);
    if (daringRequest) {
      let answer;
      if (daringRequest.action === 'log') {
        const days = daring.logDaring(learningDir, daringRequest.score);
        const avg = daring.weekAverage(days);
        answer = `Daring logged: ${daringRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = daring.weekAverage(daring.loadDaring(learningDir));
        answer = avg
          ? `Your 7-day daring average is ${avg.toFixed(1)}/10.`
          : 'No daring logged yet. Try "daring 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Adventurousness log (web v502).
    const adventurousnessRequest = adventurousness.parseAdventurousnessRequest(latestRequest);
    if (adventurousnessRequest) {
      let answer;
      if (adventurousnessRequest.action === 'log') {
        const days = adventurousness.logAdventurousness(learningDir, adventurousnessRequest.score);
        const avg = adventurousness.weekAverage(days);
        answer = `Adventurousness logged: ${adventurousnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = adventurousness.weekAverage(adventurousness.loadAdventurousness(learningDir));
        answer = avg
          ? `Your 7-day adventurousness average is ${avg.toFixed(1)}/10.`
          : 'No adventurousness logged yet. Try "adventurousness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Exploration log (web v503).
    const explorationRequest = exploration.parseExplorationRequest(latestRequest);
    if (explorationRequest) {
      let answer;
      if (explorationRequest.action === 'log') {
        const days = exploration.logExploration(learningDir, explorationRequest.score);
        const avg = exploration.weekAverage(days);
        answer = `Exploration logged: ${explorationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = exploration.weekAverage(exploration.loadExploration(learningDir));
        answer = avg
          ? `Your 7-day exploration average is ${avg.toFixed(1)}/10.`
          : 'No exploration logged yet. Try "exploration 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Discovery log (web v504).
    const discoveryRequest = discovery.parseDiscoveryRequest(latestRequest);
    if (discoveryRequest) {
      let answer;
      if (discoveryRequest.action === 'log') {
        const days = discovery.logDiscovery(learningDir, discoveryRequest.score);
        const avg = discovery.weekAverage(days);
        answer = `Discovery logged: ${discoveryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = discovery.weekAverage(discovery.loadDiscovery(learningDir));
        answer = avg
          ? `Your 7-day discovery average is ${avg.toFixed(1)}/10.`
          : 'No discovery logged yet. Try "discovery 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Invention log (web v505).
    const inventionRequest = invention.parseInventionRequest(latestRequest);
    if (inventionRequest) {
      let answer;
      if (inventionRequest.action === 'log') {
        const days = invention.logInvention(learningDir, inventionRequest.score);
        const avg = invention.weekAverage(days);
        answer = `Invention logged: ${inventionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = invention.weekAverage(invention.loadInvention(learningDir));
        answer = avg
          ? `Your 7-day invention average is ${avg.toFixed(1)}/10.`
          : 'No invention logged yet. Try "invention 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Innovation log (web v506).
    const innovationRequest = innovation.parseInnovationRequest(latestRequest);
    if (innovationRequest) {
      let answer;
      if (innovationRequest.action === 'log') {
        const days = innovation.logInnovation(learningDir, innovationRequest.score);
        const avg = innovation.weekAverage(days);
        answer = `Innovation logged: ${innovationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = innovation.weekAverage(innovation.loadInnovation(learningDir));
        answer = avg
          ? `Your 7-day innovation average is ${avg.toFixed(1)}/10.`
          : 'No innovation logged yet. Try "innovation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Experimentation log (web v507).
    const experimentationRequest = experimentation.parseExperimentationRequest(latestRequest);
    if (experimentationRequest) {
      let answer;
      if (experimentationRequest.action === 'log') {
        const days = experimentation.logExperimentation(learningDir, experimentationRequest.score);
        const avg = experimentation.weekAverage(days);
        answer = `Experimentation logged: ${experimentationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = experimentation.weekAverage(experimentation.loadExperimentation(learningDir));
        answer = avg
          ? `Your 7-day experimentation average is ${avg.toFixed(1)}/10.`
          : 'No experimentation logged yet. Try "experimentation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Research Score log (web v508).
    const research_scoreRequest = research_score.parseResearchScoreRequest(latestRequest);
    if (research_scoreRequest) {
      let answer;
      if (research_scoreRequest.action === 'log') {
        const days = research_score.logResearchScore(learningDir, research_scoreRequest.score);
        const avg = research_score.weekAverage(days);
        answer = `Research Score logged: ${research_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = research_score.weekAverage(research_score.loadResearchScore(learningDir));
        answer = avg
          ? `Your 7-day research score average is ${avg.toFixed(1)}/10.`
          : 'No research score logged yet. Try "research score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Inquiry log (web v509).
    const inquiryRequest = inquiry.parseInquiryRequest(latestRequest);
    if (inquiryRequest) {
      let answer;
      if (inquiryRequest.action === 'log') {
        const days = inquiry.logInquiry(learningDir, inquiryRequest.score);
        const avg = inquiry.weekAverage(days);
        answer = `Inquiry logged: ${inquiryRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = inquiry.weekAverage(inquiry.loadInquiry(learningDir));
        answer = avg
          ? `Your 7-day inquiry average is ${avg.toFixed(1)}/10.`
          : 'No inquiry logged yet. Try "inquiry 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Questioning log (web v510).
    const questioningRequest = questioning.parseQuestioningRequest(latestRequest);
    if (questioningRequest) {
      let answer;
      if (questioningRequest.action === 'log') {
        const days = questioning.logQuestioning(learningDir, questioningRequest.score);
        const avg = questioning.weekAverage(days);
        answer = `Questioning logged: ${questioningRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = questioning.weekAverage(questioning.loadQuestioning(learningDir));
        answer = avg
          ? `Your 7-day questioning average is ${avg.toFixed(1)}/10.`
          : 'No questioning logged yet. Try "questioning 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Scepticism log (web v511).
    const scepticismRequest = scepticism.parseScepticismRequest(latestRequest);
    if (scepticismRequest) {
      let answer;
      if (scepticismRequest.action === 'log') {
        const days = scepticism.logScepticism(learningDir, scepticismRequest.score);
        const avg = scepticism.weekAverage(days);
        answer = `Scepticism logged: ${scepticismRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = scepticism.weekAverage(scepticism.loadScepticism(learningDir));
        answer = avg
          ? `Your 7-day scepticism average is ${avg.toFixed(1)}/10.`
          : 'No scepticism logged yet. Try "scepticism 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Critical Thinking log (web v512).
    const critical_thinkingRequest = critical_thinking.parseCriticalThinkingRequest(latestRequest);
    if (critical_thinkingRequest) {
      let answer;
      if (critical_thinkingRequest.action === 'log') {
        const days = critical_thinking.logCriticalThinking(learningDir, critical_thinkingRequest.score);
        const avg = critical_thinking.weekAverage(days);
        answer = `Critical Thinking logged: ${critical_thinkingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = critical_thinking.weekAverage(critical_thinking.loadCriticalThinking(learningDir));
        answer = avg
          ? `Your 7-day critical thinking average is ${avg.toFixed(1)}/10.`
          : 'No critical thinking logged yet. Try "critical thinking 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Open Mindedness log (web v513).
    const open_mindednessRequest = open_mindedness.parseOpenMindednessRequest(latestRequest);
    if (open_mindednessRequest) {
      let answer;
      if (open_mindednessRequest.action === 'log') {
        const days = open_mindedness.logOpenMindedness(learningDir, open_mindednessRequest.score);
        const avg = open_mindedness.weekAverage(days);
        answer = `Open Mindedness logged: ${open_mindednessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = open_mindedness.weekAverage(open_mindedness.loadOpenMindedness(learningDir));
        answer = avg
          ? `Your 7-day open mindedness average is ${avg.toFixed(1)}/10.`
          : 'No open mindedness logged yet. Try "open mindedness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Adaptability log (web v514).
    const adaptabilityRequest = adaptability.parseAdaptabilityRequest(latestRequest);
    if (adaptabilityRequest) {
      let answer;
      if (adaptabilityRequest.action === 'log') {
        const days = adaptability.logAdaptability(learningDir, adaptabilityRequest.score);
        const avg = adaptability.weekAverage(days);
        answer = `Adaptability logged: ${adaptabilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = adaptability.weekAverage(adaptability.loadAdaptability(learningDir));
        answer = avg
          ? `Your 7-day adaptability average is ${avg.toFixed(1)}/10.`
          : 'No adaptability logged yet. Try "adaptability 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Versatility log (web v515).
    const versatilityRequest = versatility.parseVersatilityRequest(latestRequest);
    if (versatilityRequest) {
      let answer;
      if (versatilityRequest.action === 'log') {
        const days = versatility.logVersatility(learningDir, versatilityRequest.score);
        const avg = versatility.weekAverage(days);
        answer = `Versatility logged: ${versatilityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = versatility.weekAverage(versatility.loadVersatility(learningDir));
        answer = avg
          ? `Your 7-day versatility average is ${avg.toFixed(1)}/10.`
          : 'No versatility logged yet. Try "versatility 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Resourcefulness log (web v516).
    const resourcefulnessRequest = resourcefulness.parseResourcefulnessRequest(latestRequest);
    if (resourcefulnessRequest) {
      let answer;
      if (resourcefulnessRequest.action === 'log') {
        const days = resourcefulness.logResourcefulness(learningDir, resourcefulnessRequest.score);
        const avg = resourcefulness.weekAverage(days);
        answer = `Resourcefulness logged: ${resourcefulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = resourcefulness.weekAverage(resourcefulness.loadResourcefulness(learningDir));
        answer = avg
          ? `Your 7-day resourcefulness average is ${avg.toFixed(1)}/10.`
          : 'No resourcefulness logged yet. Try "resourcefulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ingenuity log (web v517).
    const ingenuityRequest = ingenuity.parseIngenuityRequest(latestRequest);
    if (ingenuityRequest) {
      let answer;
      if (ingenuityRequest.action === 'log') {
        const days = ingenuity.logIngenuity(learningDir, ingenuityRequest.score);
        const avg = ingenuity.weekAverage(days);
        answer = `Ingenuity logged: ${ingenuityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ingenuity.weekAverage(ingenuity.loadIngenuity(learningDir));
        answer = avg
          ? `Your 7-day ingenuity average is ${avg.toFixed(1)}/10.`
          : 'No ingenuity logged yet. Try "ingenuity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Cleverness log (web v518).
    const clevernessRequest = cleverness.parseClevernessRequest(latestRequest);
    if (clevernessRequest) {
      let answer;
      if (clevernessRequest.action === 'log') {
        const days = cleverness.logCleverness(learningDir, clevernessRequest.score);
        const avg = cleverness.weekAverage(days);
        answer = `Cleverness logged: ${clevernessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = cleverness.weekAverage(cleverness.loadCleverness(learningDir));
        answer = avg
          ? `Your 7-day cleverness average is ${avg.toFixed(1)}/10.`
          : 'No cleverness logged yet. Try "cleverness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Intelligence Score log (web v519).
    const intelligence_scoreRequest = intelligence_score.parseIntelligenceScoreRequest(latestRequest);
    if (intelligence_scoreRequest) {
      let answer;
      if (intelligence_scoreRequest.action === 'log') {
        const days = intelligence_score.logIntelligenceScore(learningDir, intelligence_scoreRequest.score);
        const avg = intelligence_score.weekAverage(days);
        answer = `Intelligence Score logged: ${intelligence_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = intelligence_score.weekAverage(intelligence_score.loadIntelligenceScore(learningDir));
        answer = avg
          ? `Your 7-day intelligence score average is ${avg.toFixed(1)}/10.`
          : 'No intelligence score logged yet. Try "intelligence score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Smartness log (web v520).
    const smartnessRequest = smartness.parseSmartnessRequest(latestRequest);
    if (smartnessRequest) {
      let answer;
      if (smartnessRequest.action === 'log') {
        const days = smartness.logSmartness(learningDir, smartnessRequest.score);
        const avg = smartness.weekAverage(days);
        answer = `Smartness logged: ${smartnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = smartness.weekAverage(smartness.loadSmartness(learningDir));
        answer = avg
          ? `Your 7-day smartness average is ${avg.toFixed(1)}/10.`
          : 'No smartness logged yet. Try "smartness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Brightness Score log (web v521).
    const brightness_scoreRequest = brightness_score.parseBrightnessScoreRequest(latestRequest);
    if (brightness_scoreRequest) {
      let answer;
      if (brightness_scoreRequest.action === 'log') {
        const days = brightness_score.logBrightnessScore(learningDir, brightness_scoreRequest.score);
        const avg = brightness_score.weekAverage(days);
        answer = `Brightness Score logged: ${brightness_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = brightness_score.weekAverage(brightness_score.loadBrightnessScore(learningDir));
        answer = avg
          ? `Your 7-day brightness score average is ${avg.toFixed(1)}/10.`
          : 'No brightness score logged yet. Try "brightness score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wit log (web v522).
    const witRequest = wit.parseWitRequest(latestRequest);
    if (witRequest) {
      let answer;
      if (witRequest.action === 'log') {
        const days = wit.logWit(learningDir, witRequest.score);
        const avg = wit.weekAverage(days);
        answer = `Wit logged: ${witRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wit.weekAverage(wit.loadWit(learningDir));
        answer = avg
          ? `Your 7-day wit average is ${avg.toFixed(1)}/10.`
          : 'No wit logged yet. Try "wit 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Humour log (web v523).
    const humourRequest = humour.parseHumourRequest(latestRequest);
    if (humourRequest) {
      let answer;
      if (humourRequest.action === 'log') {
        const days = humour.logHumour(learningDir, humourRequest.score);
        const avg = humour.weekAverage(days);
        answer = `Humour logged: ${humourRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = humour.weekAverage(humour.loadHumour(learningDir));
        answer = avg
          ? `Your 7-day humour average is ${avg.toFixed(1)}/10.`
          : 'No humour logged yet. Try "humour 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Playfulness log (web v524).
    const playfulnessRequest = playfulness.parsePlayfulnessRequest(latestRequest);
    if (playfulnessRequest) {
      let answer;
      if (playfulnessRequest.action === 'log') {
        const days = playfulness.logPlayfulness(learningDir, playfulnessRequest.score);
        const avg = playfulness.weekAverage(days);
        answer = `Playfulness logged: ${playfulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = playfulness.weekAverage(playfulness.loadPlayfulness(learningDir));
        answer = avg
          ? `Your 7-day playfulness average is ${avg.toFixed(1)}/10.`
          : 'No playfulness logged yet. Try "playfulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Cheerfulness log (web v525).
    const cheerfulnessRequest = cheerfulness.parseCheerfulnessRequest(latestRequest);
    if (cheerfulnessRequest) {
      let answer;
      if (cheerfulnessRequest.action === 'log') {
        const days = cheerfulness.logCheerfulness(learningDir, cheerfulnessRequest.score);
        const avg = cheerfulness.weekAverage(days);
        answer = `Cheerfulness logged: ${cheerfulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = cheerfulness.weekAverage(cheerfulness.loadCheerfulness(learningDir));
        answer = avg
          ? `Your 7-day cheerfulness average is ${avg.toFixed(1)}/10.`
          : 'No cheerfulness logged yet. Try "cheerfulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Merriment log (web v526).
    const merrimentRequest = merriment.parseMerrimentRequest(latestRequest);
    if (merrimentRequest) {
      let answer;
      if (merrimentRequest.action === 'log') {
        const days = merriment.logMerriment(learningDir, merrimentRequest.score);
        const avg = merriment.weekAverage(days);
        answer = `Merriment logged: ${merrimentRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = merriment.weekAverage(merriment.loadMerriment(learningDir));
        answer = avg
          ? `Your 7-day merriment average is ${avg.toFixed(1)}/10.`
          : 'No merriment logged yet. Try "merriment 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Laughter Score log (web v527).
    const laughter_scoreRequest = laughter_score.parseLaughterScoreRequest(latestRequest);
    if (laughter_scoreRequest) {
      let answer;
      if (laughter_scoreRequest.action === 'log') {
        const days = laughter_score.logLaughterScore(learningDir, laughter_scoreRequest.score);
        const avg = laughter_score.weekAverage(days);
        answer = `Laughter Score logged: ${laughter_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = laughter_score.weekAverage(laughter_score.loadLaughterScore(learningDir));
        answer = avg
          ? `Your 7-day laughter score average is ${avg.toFixed(1)}/10.`
          : 'No laughter score logged yet. Try "laughter score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Smile Score log (web v528).
    const smile_scoreRequest = smile_score.parseSmileScoreRequest(latestRequest);
    if (smile_scoreRequest) {
      let answer;
      if (smile_scoreRequest.action === 'log') {
        const days = smile_score.logSmileScore(learningDir, smile_scoreRequest.score);
        const avg = smile_score.weekAverage(days);
        answer = `Smile Score logged: ${smile_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = smile_score.weekAverage(smile_score.loadSmileScore(learningDir));
        answer = avg
          ? `Your 7-day smile score average is ${avg.toFixed(1)}/10.`
          : 'No smile score logged yet. Try "smile score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Delight log (web v529).
    const delightRequest = delight.parseDelightRequest(latestRequest);
    if (delightRequest) {
      let answer;
      if (delightRequest.action === 'log') {
        const days = delight.logDelight(learningDir, delightRequest.score);
        const avg = delight.weekAverage(days);
        answer = `Delight logged: ${delightRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = delight.weekAverage(delight.loadDelight(learningDir));
        answer = avg
          ? `Your 7-day delight average is ${avg.toFixed(1)}/10.`
          : 'No delight logged yet. Try "delight 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Bliss log (web v530).
    const blissRequest = bliss.parseBlissRequest(latestRequest);
    if (blissRequest) {
      let answer;
      if (blissRequest.action === 'log') {
        const days = bliss.logBliss(learningDir, blissRequest.score);
        const avg = bliss.weekAverage(days);
        answer = `Bliss logged: ${blissRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = bliss.weekAverage(bliss.loadBliss(learningDir));
        answer = avg
          ? `Your 7-day bliss average is ${avg.toFixed(1)}/10.`
          : 'No bliss logged yet. Try "bliss 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Euphoria log (web v531).
    const euphoriaRequest = euphoria.parseEuphoriaRequest(latestRequest);
    if (euphoriaRequest) {
      let answer;
      if (euphoriaRequest.action === 'log') {
        const days = euphoria.logEuphoria(learningDir, euphoriaRequest.score);
        const avg = euphoria.weekAverage(days);
        answer = `Euphoria logged: ${euphoriaRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = euphoria.weekAverage(euphoria.loadEuphoria(learningDir));
        answer = avg
          ? `Your 7-day euphoria average is ${avg.toFixed(1)}/10.`
          : 'No euphoria logged yet. Try "euphoria 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Elation log (web v532).
    const elationRequest = elation.parseElationRequest(latestRequest);
    if (elationRequest) {
      let answer;
      if (elationRequest.action === 'log') {
        const days = elation.logElation(learningDir, elationRequest.score);
        const avg = elation.weekAverage(days);
        answer = `Elation logged: ${elationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = elation.weekAverage(elation.loadElation(learningDir));
        answer = avg
          ? `Your 7-day elation average is ${avg.toFixed(1)}/10.`
          : 'No elation logged yet. Try "elation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Exhilaration log (web v533).
    const exhilarationRequest = exhilaration.parseExhilarationRequest(latestRequest);
    if (exhilarationRequest) {
      let answer;
      if (exhilarationRequest.action === 'log') {
        const days = exhilaration.logExhilaration(learningDir, exhilarationRequest.score);
        const avg = exhilaration.weekAverage(days);
        answer = `Exhilaration logged: ${exhilarationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = exhilaration.weekAverage(exhilaration.loadExhilaration(learningDir));
        answer = avg
          ? `Your 7-day exhilaration average is ${avg.toFixed(1)}/10.`
          : 'No exhilaration logged yet. Try "exhilaration 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Thrill Score log (web v534).
    const thrill_scoreRequest = thrill_score.parseThrillScoreRequest(latestRequest);
    if (thrill_scoreRequest) {
      let answer;
      if (thrill_scoreRequest.action === 'log') {
        const days = thrill_score.logThrillScore(learningDir, thrill_scoreRequest.score);
        const avg = thrill_score.weekAverage(days);
        answer = `Thrill Score logged: ${thrill_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = thrill_score.weekAverage(thrill_score.loadThrillScore(learningDir));
        answer = avg
          ? `Your 7-day thrill score average is ${avg.toFixed(1)}/10.`
          : 'No thrill score logged yet. Try "thrill score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Excitement log (web v535).
    const excitementRequest = excitement.parseExcitementRequest(latestRequest);
    if (excitementRequest) {
      let answer;
      if (excitementRequest.action === 'log') {
        const days = excitement.logExcitement(learningDir, excitementRequest.score);
        const avg = excitement.weekAverage(days);
        answer = `Excitement logged: ${excitementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = excitement.weekAverage(excitement.loadExcitement(learningDir));
        answer = avg
          ? `Your 7-day excitement average is ${avg.toFixed(1)}/10.`
          : 'No excitement logged yet. Try "excitement 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Anticipation log (web v536).
    const anticipationRequest = anticipation.parseAnticipationRequest(latestRequest);
    if (anticipationRequest) {
      let answer;
      if (anticipationRequest.action === 'log') {
        const days = anticipation.logAnticipation(learningDir, anticipationRequest.score);
        const avg = anticipation.weekAverage(days);
        answer = `Anticipation logged: ${anticipationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = anticipation.weekAverage(anticipation.loadAnticipation(learningDir));
        answer = avg
          ? `Your 7-day anticipation average is ${avg.toFixed(1)}/10.`
          : 'No anticipation logged yet. Try "anticipation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Eagerness log (web v537).
    const eagernessRequest = eagerness.parseEagernessRequest(latestRequest);
    if (eagernessRequest) {
      let answer;
      if (eagernessRequest.action === 'log') {
        const days = eagerness.logEagerness(learningDir, eagernessRequest.score);
        const avg = eagerness.weekAverage(days);
        answer = `Eagerness logged: ${eagernessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = eagerness.weekAverage(eagerness.loadEagerness(learningDir));
        answer = avg
          ? `Your 7-day eagerness average is ${avg.toFixed(1)}/10.`
          : 'No eagerness logged yet. Try "eagerness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Keenness log (web v538).
    const keennessRequest = keenness.parseKeennessRequest(latestRequest);
    if (keennessRequest) {
      let answer;
      if (keennessRequest.action === 'log') {
        const days = keenness.logKeenness(learningDir, keennessRequest.score);
        const avg = keenness.weekAverage(days);
        answer = `Keenness logged: ${keennessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = keenness.weekAverage(keenness.loadKeenness(learningDir));
        answer = avg
          ? `Your 7-day keenness average is ${avg.toFixed(1)}/10.`
          : 'No keenness logged yet. Try "keenness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Willingness log (web v539).
    const willingnessRequest = willingness.parseWillingnessRequest(latestRequest);
    if (willingnessRequest) {
      let answer;
      if (willingnessRequest.action === 'log') {
        const days = willingness.logWillingness(learningDir, willingnessRequest.score);
        const avg = willingness.weekAverage(days);
        answer = `Willingness logged: ${willingnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = willingness.weekAverage(willingness.loadWillingness(learningDir));
        answer = avg
          ? `Your 7-day willingness average is ${avg.toFixed(1)}/10.`
          : 'No willingness logged yet. Try "willingness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Preparedness log (web v540).
    const preparednessRequest = preparedness.parsePreparednessRequest(latestRequest);
    if (preparednessRequest) {
      let answer;
      if (preparednessRequest.action === 'log') {
        const days = preparedness.logPreparedness(learningDir, preparednessRequest.score);
        const avg = preparedness.weekAverage(days);
        answer = `Preparedness logged: ${preparednessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = preparedness.weekAverage(preparedness.loadPreparedness(learningDir));
        answer = avg
          ? `Your 7-day preparedness average is ${avg.toFixed(1)}/10.`
          : 'No preparedness logged yet. Try "preparedness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Vigilance log (web v541).
    const vigilanceRequest = vigilance.parseVigilanceRequest(latestRequest);
    if (vigilanceRequest) {
      let answer;
      if (vigilanceRequest.action === 'log') {
        const days = vigilance.logVigilance(learningDir, vigilanceRequest.score);
        const avg = vigilance.weekAverage(days);
        answer = `Vigilance logged: ${vigilanceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = vigilance.weekAverage(vigilance.loadVigilance(learningDir));
        answer = avg
          ? `Your 7-day vigilance average is ${avg.toFixed(1)}/10.`
          : 'No vigilance logged yet. Try "vigilance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Watchfulness log (web v542).
    const watchfulnessRequest = watchfulness.parseWatchfulnessRequest(latestRequest);
    if (watchfulnessRequest) {
      let answer;
      if (watchfulnessRequest.action === 'log') {
        const days = watchfulness.logWatchfulness(learningDir, watchfulnessRequest.score);
        const avg = watchfulness.weekAverage(days);
        answer = `Watchfulness logged: ${watchfulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = watchfulness.weekAverage(watchfulness.loadWatchfulness(learningDir));
        answer = avg
          ? `Your 7-day watchfulness average is ${avg.toFixed(1)}/10.`
          : 'No watchfulness logged yet. Try "watchfulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Carefulness log (web v543).
    const carefulnessRequest = carefulness.parseCarefulnessRequest(latestRequest);
    if (carefulnessRequest) {
      let answer;
      if (carefulnessRequest.action === 'log') {
        const days = carefulness.logCarefulness(learningDir, carefulnessRequest.score);
        const avg = carefulness.weekAverage(days);
        answer = `Carefulness logged: ${carefulnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = carefulness.weekAverage(carefulness.loadCarefulness(learningDir));
        answer = avg
          ? `Your 7-day carefulness average is ${avg.toFixed(1)}/10.`
          : 'No carefulness logged yet. Try "carefulness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Caution log (web v544).
    const cautionRequest = caution.parseCautionRequest(latestRequest);
    if (cautionRequest) {
      let answer;
      if (cautionRequest.action === 'log') {
        const days = caution.logCaution(learningDir, cautionRequest.score);
        const avg = caution.weekAverage(days);
        answer = `Caution logged: ${cautionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = caution.weekAverage(caution.loadCaution(learningDir));
        answer = avg
          ? `Your 7-day caution average is ${avg.toFixed(1)}/10.`
          : 'No caution logged yet. Try "caution 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Prudence log (web v545).
    const prudenceRequest = prudence.parsePrudenceRequest(latestRequest);
    if (prudenceRequest) {
      let answer;
      if (prudenceRequest.action === 'log') {
        const days = prudence.logPrudence(learningDir, prudenceRequest.score);
        const avg = prudence.weekAverage(days);
        answer = `Prudence logged: ${prudenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = prudence.weekAverage(prudence.loadPrudence(learningDir));
        answer = avg
          ? `Your 7-day prudence average is ${avg.toFixed(1)}/10.`
          : 'No prudence logged yet. Try "prudence 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Diligence log (web v546).
    const diligenceRequest = diligence.parseDiligenceRequest(latestRequest);
    if (diligenceRequest) {
      let answer;
      if (diligenceRequest.action === 'log') {
        const days = diligence.logDiligence(learningDir, diligenceRequest.score);
        const avg = diligence.weekAverage(days);
        answer = `Diligence logged: ${diligenceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = diligence.weekAverage(diligence.loadDiligence(learningDir));
        answer = avg
          ? `Your 7-day diligence average is ${avg.toFixed(1)}/10.`
          : 'No diligence logged yet. Try "diligence 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Thoroughness log (web v547).
    const thoroughnessRequest = thoroughness.parseThoroughnessRequest(latestRequest);
    if (thoroughnessRequest) {
      let answer;
      if (thoroughnessRequest.action === 'log') {
        const days = thoroughness.logThoroughness(learningDir, thoroughnessRequest.score);
        const avg = thoroughness.weekAverage(days);
        answer = `Thoroughness logged: ${thoroughnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = thoroughness.weekAverage(thoroughness.loadThoroughness(learningDir));
        answer = avg
          ? `Your 7-day thoroughness average is ${avg.toFixed(1)}/10.`
          : 'No thoroughness logged yet. Try "thoroughness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Meticulousness log (web v548).
    const meticulousnessRequest = meticulousness.parseMeticulousnessRequest(latestRequest);
    if (meticulousnessRequest) {
      let answer;
      if (meticulousnessRequest.action === 'log') {
        const days = meticulousness.logMeticulousness(learningDir, meticulousnessRequest.score);
        const avg = meticulousness.weekAverage(days);
        answer = `Meticulousness logged: ${meticulousnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = meticulousness.weekAverage(meticulousness.loadMeticulousness(learningDir));
        answer = avg
          ? `Your 7-day meticulousness average is ${avg.toFixed(1)}/10.`
          : 'No meticulousness logged yet. Try "meticulousness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Precision Score log (web v549).
    const precision_scoreRequest = precision_score.parsePrecisionScoreRequest(latestRequest);
    if (precision_scoreRequest) {
      let answer;
      if (precision_scoreRequest.action === 'log') {
        const days = precision_score.logPrecisionScore(learningDir, precision_scoreRequest.score);
        const avg = precision_score.weekAverage(days);
        answer = `Precision Score logged: ${precision_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = precision_score.weekAverage(precision_score.loadPrecisionScore(learningDir));
        answer = avg
          ? `Your 7-day precision score average is ${avg.toFixed(1)}/10.`
          : 'No precision score logged yet. Try "precision score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Accuracy Score log (web v550).
    const accuracy_scoreRequest = accuracy_score.parseAccuracyScoreRequest(latestRequest);
    if (accuracy_scoreRequest) {
      let answer;
      if (accuracy_scoreRequest.action === 'log') {
        const days = accuracy_score.logAccuracyScore(learningDir, accuracy_scoreRequest.score);
        const avg = accuracy_score.weekAverage(days);
        answer = `Accuracy Score logged: ${accuracy_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = accuracy_score.weekAverage(accuracy_score.loadAccuracyScore(learningDir));
        answer = avg
          ? `Your 7-day accuracy score average is ${avg.toFixed(1)}/10.`
          : 'No accuracy score logged yet. Try "accuracy score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Exactness log (web v551).
    const exactnessRequest = exactness.parseExactnessRequest(latestRequest);
    if (exactnessRequest) {
      let answer;
      if (exactnessRequest.action === 'log') {
        const days = exactness.logExactness(learningDir, exactnessRequest.score);
        const avg = exactness.weekAverage(days);
        answer = `Exactness logged: ${exactnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = exactness.weekAverage(exactness.loadExactness(learningDir));
        answer = avg
          ? `Your 7-day exactness average is ${avg.toFixed(1)}/10.`
          : 'No exactness logged yet. Try "exactness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Neatness log (web v552).
    const neatnessRequest = neatness.parseNeatnessRequest(latestRequest);
    if (neatnessRequest) {
      let answer;
      if (neatnessRequest.action === 'log') {
        const days = neatness.logNeatness(learningDir, neatnessRequest.score);
        const avg = neatness.weekAverage(days);
        answer = `Neatness logged: ${neatnessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = neatness.weekAverage(neatness.loadNeatness(learningDir));
        answer = avg
          ? `Your 7-day neatness average is ${avg.toFixed(1)}/10.`
          : 'No neatness logged yet. Try "neatness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Orderliness log (web v553).
    const orderlinessRequest = orderliness.parseOrderlinessRequest(latestRequest);
    if (orderlinessRequest) {
      let answer;
      if (orderlinessRequest.action === 'log') {
        const days = orderliness.logOrderliness(learningDir, orderlinessRequest.score);
        const avg = orderliness.weekAverage(days);
        answer = `Orderliness logged: ${orderlinessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = orderliness.weekAverage(orderliness.loadOrderliness(learningDir));
        answer = avg
          ? `Your 7-day orderliness average is ${avg.toFixed(1)}/10.`
          : 'No orderliness logged yet. Try "orderliness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // System Score log (web v554).
    const system_scoreRequest = system_score.parseSystemScoreRequest(latestRequest);
    if (system_scoreRequest) {
      let answer;
      if (system_scoreRequest.action === 'log') {
        const days = system_score.logSystemScore(learningDir, system_scoreRequest.score);
        const avg = system_score.weekAverage(days);
        answer = `System Score logged: ${system_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = system_score.weekAverage(system_score.loadSystemScore(learningDir));
        answer = avg
          ? `Your 7-day system score average is ${avg.toFixed(1)}/10.`
          : 'No system score logged yet. Try "system score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Method Score log (web v555).
    const method_scoreRequest = method_score.parseMethodScoreRequest(latestRequest);
    if (method_scoreRequest) {
      let answer;
      if (method_scoreRequest.action === 'log') {
        const days = method_score.logMethodScore(learningDir, method_scoreRequest.score);
        const avg = method_score.weekAverage(days);
        answer = `Method Score logged: ${method_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = method_score.weekAverage(method_score.loadMethodScore(learningDir));
        answer = avg
          ? `Your 7-day method score average is ${avg.toFixed(1)}/10.`
          : 'No method score logged yet. Try "method score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Routine Score log (web v556).
    const routine_scoreRequest = routine_score.parseRoutineScoreRequest(latestRequest);
    if (routine_scoreRequest) {
      let answer;
      if (routine_scoreRequest.action === 'log') {
        const days = routine_score.logRoutineScore(learningDir, routine_scoreRequest.score);
        const avg = routine_score.weekAverage(days);
        answer = `Routine Score logged: ${routine_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = routine_score.weekAverage(routine_score.loadRoutineScore(learningDir));
        answer = avg
          ? `Your 7-day routine score average is ${avg.toFixed(1)}/10.`
          : 'No routine score logged yet. Try "routine score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Habit Score log (web v557).
    const habit_scoreRequest = habit_score.parseHabitScoreRequest(latestRequest);
    if (habit_scoreRequest) {
      let answer;
      if (habit_scoreRequest.action === 'log') {
        const days = habit_score.logHabitScore(learningDir, habit_scoreRequest.score);
        const avg = habit_score.weekAverage(days);
        answer = `Habit Score logged: ${habit_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = habit_score.weekAverage(habit_score.loadHabitScore(learningDir));
        answer = avg
          ? `Your 7-day habit score average is ${avg.toFixed(1)}/10.`
          : 'No habit score logged yet. Try "habit score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ritual Score log (web v558).
    const ritual_scoreRequest = ritual_score.parseRitualScoreRequest(latestRequest);
    if (ritual_scoreRequest) {
      let answer;
      if (ritual_scoreRequest.action === 'log') {
        const days = ritual_score.logRitualScore(learningDir, ritual_scoreRequest.score);
        const avg = ritual_score.weekAverage(days);
        answer = `Ritual Score logged: ${ritual_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ritual_score.weekAverage(ritual_score.loadRitualScore(learningDir));
        answer = avg
          ? `Your 7-day ritual score average is ${avg.toFixed(1)}/10.`
          : 'No ritual score logged yet. Try "ritual score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Structure Score log (web v559).
    const structure_scoreRequest = structure_score.parseStructureScoreRequest(latestRequest);
    if (structure_scoreRequest) {
      let answer;
      if (structure_scoreRequest.action === 'log') {
        const days = structure_score.logStructureScore(learningDir, structure_scoreRequest.score);
        const avg = structure_score.weekAverage(days);
        answer = `Structure Score logged: ${structure_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = structure_score.weekAverage(structure_score.loadStructureScore(learningDir));
        answer = avg
          ? `Your 7-day structure score average is ${avg.toFixed(1)}/10.`
          : 'No structure score logged yet. Try "structure score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Framework Score log (web v560).
    const framework_scoreRequest = framework_score.parseFrameworkScoreRequest(latestRequest);
    if (framework_scoreRequest) {
      let answer;
      if (framework_scoreRequest.action === 'log') {
        const days = framework_score.logFrameworkScore(learningDir, framework_scoreRequest.score);
        const avg = framework_score.weekAverage(days);
        answer = `Framework Score logged: ${framework_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = framework_score.weekAverage(framework_score.loadFrameworkScore(learningDir));
        answer = avg
          ? `Your 7-day framework score average is ${avg.toFixed(1)}/10.`
          : 'No framework score logged yet. Try "framework score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Process Score log (web v561).
    const process_scoreRequest = process_score.parseProcessScoreRequest(latestRequest);
    if (process_scoreRequest) {
      let answer;
      if (process_scoreRequest.action === 'log') {
        const days = process_score.logProcessScore(learningDir, process_scoreRequest.score);
        const avg = process_score.weekAverage(days);
        answer = `Process Score logged: ${process_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = process_score.weekAverage(process_score.loadProcessScore(learningDir));
        answer = avg
          ? `Your 7-day process score average is ${avg.toFixed(1)}/10.`
          : 'No process score logged yet. Try "process score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Workflow Score log (web v562).
    const workflow_scoreRequest = workflow_score.parseWorkflowScoreRequest(latestRequest);
    if (workflow_scoreRequest) {
      let answer;
      if (workflow_scoreRequest.action === 'log') {
        const days = workflow_score.logWorkflowScore(learningDir, workflow_scoreRequest.score);
        const avg = workflow_score.weekAverage(days);
        answer = `Workflow Score logged: ${workflow_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = workflow_score.weekAverage(workflow_score.loadWorkflowScore(learningDir));
        answer = avg
          ? `Your 7-day workflow score average is ${avg.toFixed(1)}/10.`
          : 'No workflow score logged yet. Try "workflow score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Efficiency Score log (web v563).
    const efficiency_scoreRequest = efficiency_score.parseEfficiencyScoreRequest(latestRequest);
    if (efficiency_scoreRequest) {
      let answer;
      if (efficiency_scoreRequest.action === 'log') {
        const days = efficiency_score.logEfficiencyScore(learningDir, efficiency_scoreRequest.score);
        const avg = efficiency_score.weekAverage(days);
        answer = `Efficiency Score logged: ${efficiency_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = efficiency_score.weekAverage(efficiency_score.loadEfficiencyScore(learningDir));
        answer = avg
          ? `Your 7-day efficiency score average is ${avg.toFixed(1)}/10.`
          : 'No efficiency score logged yet. Try "efficiency score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Effectiveness log (web v564).
    const effectivenessRequest = effectiveness.parseEffectivenessRequest(latestRequest);
    if (effectivenessRequest) {
      let answer;
      if (effectivenessRequest.action === 'log') {
        const days = effectiveness.logEffectiveness(learningDir, effectivenessRequest.score);
        const avg = effectiveness.weekAverage(days);
        answer = `Effectiveness logged: ${effectivenessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = effectiveness.weekAverage(effectiveness.loadEffectiveness(learningDir));
        answer = avg
          ? `Your 7-day effectiveness average is ${avg.toFixed(1)}/10.`
          : 'No effectiveness logged yet. Try "effectiveness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Output Score log (web v565).
    const output_scoreRequest = output_score.parseOutputScoreRequest(latestRequest);
    if (output_scoreRequest) {
      let answer;
      if (output_scoreRequest.action === 'log') {
        const days = output_score.logOutputScore(learningDir, output_scoreRequest.score);
        const avg = output_score.weekAverage(days);
        answer = `Output Score logged: ${output_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = output_score.weekAverage(output_score.loadOutputScore(learningDir));
        answer = avg
          ? `Your 7-day output score average is ${avg.toFixed(1)}/10.`
          : 'No output score logged yet. Try "output score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Throughput Score log (web v566).
    const throughput_scoreRequest = throughput_score.parseThroughputScoreRequest(latestRequest);
    if (throughput_scoreRequest) {
      let answer;
      if (throughput_scoreRequest.action === 'log') {
        const days = throughput_score.logThroughputScore(learningDir, throughput_scoreRequest.score);
        const avg = throughput_score.weekAverage(days);
        answer = `Throughput Score logged: ${throughput_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = throughput_score.weekAverage(throughput_score.loadThroughputScore(learningDir));
        answer = avg
          ? `Your 7-day throughput score average is ${avg.toFixed(1)}/10.`
          : 'No throughput score logged yet. Try "throughput score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Quality Score log (web v567).
    const quality_scoreRequest = quality_score.parseQualityScoreRequest(latestRequest);
    if (quality_scoreRequest) {
      let answer;
      if (quality_scoreRequest.action === 'log') {
        const days = quality_score.logQualityScore(learningDir, quality_scoreRequest.score);
        const avg = quality_score.weekAverage(days);
        answer = `Quality Score logged: ${quality_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = quality_score.weekAverage(quality_score.loadQualityScore(learningDir));
        answer = avg
          ? `Your 7-day quality score average is ${avg.toFixed(1)}/10.`
          : 'No quality score logged yet. Try "quality score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Standard Score log (web v568).
    const standard_scoreRequest = standard_score.parseStandardScoreRequest(latestRequest);
    if (standard_scoreRequest) {
      let answer;
      if (standard_scoreRequest.action === 'log') {
        const days = standard_score.logStandardScore(learningDir, standard_scoreRequest.score);
        const avg = standard_score.weekAverage(days);
        answer = `Standard Score logged: ${standard_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = standard_score.weekAverage(standard_score.loadStandardScore(learningDir));
        answer = avg
          ? `Your 7-day standard score average is ${avg.toFixed(1)}/10.`
          : 'No standard score logged yet. Try "standard score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Craft Score log (web v569).
    const craft_scoreRequest = craft_score.parseCraftScoreRequest(latestRequest);
    if (craft_scoreRequest) {
      let answer;
      if (craft_scoreRequest.action === 'log') {
        const days = craft_score.logCraftScore(learningDir, craft_scoreRequest.score);
        const avg = craft_score.weekAverage(days);
        answer = `Craft Score logged: ${craft_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = craft_score.weekAverage(craft_score.loadCraftScore(learningDir));
        answer = avg
          ? `Your 7-day craft score average is ${avg.toFixed(1)}/10.`
          : 'No craft score logged yet. Try "craft score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Technique log (web v570).
    const techniqueRequest = technique.parseTechniqueRequest(latestRequest);
    if (techniqueRequest) {
      let answer;
      if (techniqueRequest.action === 'log') {
        const days = technique.logTechnique(learningDir, techniqueRequest.score);
        const avg = technique.weekAverage(days);
        answer = `Technique logged: ${techniqueRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = technique.weekAverage(technique.loadTechnique(learningDir));
        answer = avg
          ? `Your 7-day technique average is ${avg.toFixed(1)}/10.`
          : 'No technique logged yet. Try "technique 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Form Score log (web v571).
    const form_scoreRequest = form_score.parseFormScoreRequest(latestRequest);
    if (form_scoreRequest) {
      let answer;
      if (form_scoreRequest.action === 'log') {
        const days = form_score.logFormScore(learningDir, form_scoreRequest.score);
        const avg = form_score.weekAverage(days);
        answer = `Form Score logged: ${form_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = form_score.weekAverage(form_score.loadFormScore(learningDir));
        answer = avg
          ? `Your 7-day form score average is ${avg.toFixed(1)}/10.`
          : 'No form score logged yet. Try "form score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Style Score log (web v572).
    const style_scoreRequest = style_score.parseStyleScoreRequest(latestRequest);
    if (style_scoreRequest) {
      let answer;
      if (style_scoreRequest.action === 'log') {
        const days = style_score.logStyleScore(learningDir, style_scoreRequest.score);
        const avg = style_score.weekAverage(days);
        answer = `Style Score logged: ${style_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = style_score.weekAverage(style_score.loadStyleScore(learningDir));
        answer = avg
          ? `Your 7-day style score average is ${avg.toFixed(1)}/10.`
          : 'No style score logged yet. Try "style score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Flair log (web v573).
    const flairRequest = flair.parseFlairRequest(latestRequest);
    if (flairRequest) {
      let answer;
      if (flairRequest.action === 'log') {
        const days = flair.logFlair(learningDir, flairRequest.score);
        const avg = flair.weekAverage(days);
        answer = `Flair logged: ${flairRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = flair.weekAverage(flair.loadFlair(learningDir));
        answer = avg
          ? `Your 7-day flair average is ${avg.toFixed(1)}/10.`
          : 'No flair logged yet. Try "flair 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Panache log (web v574).
    const panacheRequest = panache.parsePanacheRequest(latestRequest);
    if (panacheRequest) {
      let answer;
      if (panacheRequest.action === 'log') {
        const days = panache.logPanache(learningDir, panacheRequest.score);
        const avg = panache.weekAverage(days);
        answer = `Panache logged: ${panacheRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = panache.weekAverage(panache.loadPanache(learningDir));
        answer = avg
          ? `Your 7-day panache average is ${avg.toFixed(1)}/10.`
          : 'No panache logged yet. Try "panache 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Elegance log (web v575).
    const eleganceRequest = elegance.parseEleganceRequest(latestRequest);
    if (eleganceRequest) {
      let answer;
      if (eleganceRequest.action === 'log') {
        const days = elegance.logElegance(learningDir, eleganceRequest.score);
        const avg = elegance.weekAverage(days);
        answer = `Elegance logged: ${eleganceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = elegance.weekAverage(elegance.loadElegance(learningDir));
        answer = avg
          ? `Your 7-day elegance average is ${avg.toFixed(1)}/10.`
          : 'No elegance logged yet. Try "elegance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Grace Score log (web v576).
    const grace_scoreRequest = grace_score.parseGraceScoreRequest(latestRequest);
    if (grace_scoreRequest) {
      let answer;
      if (grace_scoreRequest.action === 'log') {
        const days = grace_score.logGraceScore(learningDir, grace_scoreRequest.score);
        const avg = grace_score.weekAverage(days);
        answer = `Grace Score logged: ${grace_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = grace_score.weekAverage(grace_score.loadGraceScore(learningDir));
        answer = avg
          ? `Your 7-day grace score average is ${avg.toFixed(1)}/10.`
          : 'No grace score logged yet. Try "grace score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Poise log (web v577).
    const poiseRequest = poise.parsePoiseRequest(latestRequest);
    if (poiseRequest) {
      let answer;
      if (poiseRequest.action === 'log') {
        const days = poise.logPoise(learningDir, poiseRequest.score);
        const avg = poise.weekAverage(days);
        answer = `Poise logged: ${poiseRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = poise.weekAverage(poise.loadPoise(learningDir));
        answer = avg
          ? `Your 7-day poise average is ${avg.toFixed(1)}/10.`
          : 'No poise logged yet. Try "poise 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Composure log (web v578).
    const composureRequest = composure.parseComposureRequest(latestRequest);
    if (composureRequest) {
      let answer;
      if (composureRequest.action === 'log') {
        const days = composure.logComposure(learningDir, composureRequest.score);
        const avg = composure.weekAverage(days);
        answer = `Composure logged: ${composureRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = composure.weekAverage(composure.loadComposure(learningDir));
        answer = avg
          ? `Your 7-day composure average is ${avg.toFixed(1)}/10.`
          : 'No composure logged yet. Try "composure 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Demeanour log (web v579).
    const demeanourRequest = demeanour.parseDemeanourRequest(latestRequest);
    if (demeanourRequest) {
      let answer;
      if (demeanourRequest.action === 'log') {
        const days = demeanour.logDemeanour(learningDir, demeanourRequest.score);
        const avg = demeanour.weekAverage(days);
        answer = `Demeanour logged: ${demeanourRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = demeanour.weekAverage(demeanour.loadDemeanour(learningDir));
        answer = avg
          ? `Your 7-day demeanour average is ${avg.toFixed(1)}/10.`
          : 'No demeanour logged yet. Try "demeanour 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Bearing log (web v580).
    const bearingRequest = bearing.parseBearingRequest(latestRequest);
    if (bearingRequest) {
      let answer;
      if (bearingRequest.action === 'log') {
        const days = bearing.logBearing(learningDir, bearingRequest.score);
        const avg = bearing.weekAverage(days);
        answer = `Bearing logged: ${bearingRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = bearing.weekAverage(bearing.loadBearing(learningDir));
        answer = avg
          ? `Your 7-day bearing average is ${avg.toFixed(1)}/10.`
          : 'No bearing logged yet. Try "bearing 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Charisma log (web v581).
    const charismaRequest = charisma.parseCharismaRequest(latestRequest);
    if (charismaRequest) {
      let answer;
      if (charismaRequest.action === 'log') {
        const days = charisma.logCharisma(learningDir, charismaRequest.score);
        const avg = charisma.weekAverage(days);
        answer = `Charisma logged: ${charismaRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = charisma.weekAverage(charisma.loadCharisma(learningDir));
        answer = avg
          ? `Your 7-day charisma average is ${avg.toFixed(1)}/10.`
          : 'No charisma logged yet. Try "charisma 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Charm Score log (web v582).
    const charm_scoreRequest = charm_score.parseCharmScoreRequest(latestRequest);
    if (charm_scoreRequest) {
      let answer;
      if (charm_scoreRequest.action === 'log') {
        const days = charm_score.logCharmScore(learningDir, charm_scoreRequest.score);
        const avg = charm_score.weekAverage(days);
        answer = `Charm Score logged: ${charm_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = charm_score.weekAverage(charm_score.loadCharmScore(learningDir));
        answer = avg
          ? `Your 7-day charm score average is ${avg.toFixed(1)}/10.`
          : 'No charm score logged yet. Try "charm score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Magnetism log (web v583).
    const magnetismRequest = magnetism.parseMagnetismRequest(latestRequest);
    if (magnetismRequest) {
      let answer;
      if (magnetismRequest.action === 'log') {
        const days = magnetism.logMagnetism(learningDir, magnetismRequest.score);
        const avg = magnetism.weekAverage(days);
        answer = `Magnetism logged: ${magnetismRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = magnetism.weekAverage(magnetism.loadMagnetism(learningDir));
        answer = avg
          ? `Your 7-day magnetism average is ${avg.toFixed(1)}/10.`
          : 'No magnetism logged yet. Try "magnetism 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Influence Score log (web v584).
    const influence_scoreRequest = influence_score.parseInfluenceScoreRequest(latestRequest);
    if (influence_scoreRequest) {
      let answer;
      if (influence_scoreRequest.action === 'log') {
        const days = influence_score.logInfluenceScore(learningDir, influence_scoreRequest.score);
        const avg = influence_score.weekAverage(days);
        answer = `Influence Score logged: ${influence_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = influence_score.weekAverage(influence_score.loadInfluenceScore(learningDir));
        answer = avg
          ? `Your 7-day influence score average is ${avg.toFixed(1)}/10.`
          : 'No influence score logged yet. Try "influence score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Persuasion log (web v585).
    const persuasionRequest = persuasion.parsePersuasionRequest(latestRequest);
    if (persuasionRequest) {
      let answer;
      if (persuasionRequest.action === 'log') {
        const days = persuasion.logPersuasion(learningDir, persuasionRequest.score);
        const avg = persuasion.weekAverage(days);
        answer = `Persuasion logged: ${persuasionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = persuasion.weekAverage(persuasion.loadPersuasion(learningDir));
        answer = avg
          ? `Your 7-day persuasion average is ${avg.toFixed(1)}/10.`
          : 'No persuasion logged yet. Try "persuasion 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Negotiation log (web v586).
    const negotiationRequest = negotiation.parseNegotiationRequest(latestRequest);
    if (negotiationRequest) {
      let answer;
      if (negotiationRequest.action === 'log') {
        const days = negotiation.logNegotiation(learningDir, negotiationRequest.score);
        const avg = negotiation.weekAverage(days);
        answer = `Negotiation logged: ${negotiationRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = negotiation.weekAverage(negotiation.loadNegotiation(learningDir));
        answer = avg
          ? `Your 7-day negotiation average is ${avg.toFixed(1)}/10.`
          : 'No negotiation logged yet. Try "negotiation 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Diplomacy log (web v587).
    const diplomacyRequest = diplomacy.parseDiplomacyRequest(latestRequest);
    if (diplomacyRequest) {
      let answer;
      if (diplomacyRequest.action === 'log') {
        const days = diplomacy.logDiplomacy(learningDir, diplomacyRequest.score);
        const avg = diplomacy.weekAverage(days);
        answer = `Diplomacy logged: ${diplomacyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = diplomacy.weekAverage(diplomacy.loadDiplomacy(learningDir));
        answer = avg
          ? `Your 7-day diplomacy average is ${avg.toFixed(1)}/10.`
          : 'No diplomacy logged yet. Try "diplomacy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Tact log (web v588).
    const tactRequest = tact.parseTactRequest(latestRequest);
    if (tactRequest) {
      let answer;
      if (tactRequest.action === 'log') {
        const days = tact.logTact(learningDir, tactRequest.score);
        const avg = tact.weekAverage(days);
        answer = `Tact logged: ${tactRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = tact.weekAverage(tact.loadTact(learningDir));
        answer = avg
          ? `Your 7-day tact average is ${avg.toFixed(1)}/10.`
          : 'No tact logged yet. Try "tact 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Finesse log (web v589).
    const finesseRequest = finesse.parseFinesseRequest(latestRequest);
    if (finesseRequest) {
      let answer;
      if (finesseRequest.action === 'log') {
        const days = finesse.logFinesse(learningDir, finesseRequest.score);
        const avg = finesse.weekAverage(days);
        answer = `Finesse logged: ${finesseRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = finesse.weekAverage(finesse.loadFinesse(learningDir));
        answer = avg
          ? `Your 7-day finesse average is ${avg.toFixed(1)}/10.`
          : 'No finesse logged yet. Try "finesse 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Subtlety log (web v590).
    const subtletyRequest = subtlety.parseSubtletyRequest(latestRequest);
    if (subtletyRequest) {
      let answer;
      if (subtletyRequest.action === 'log') {
        const days = subtlety.logSubtlety(learningDir, subtletyRequest.score);
        const avg = subtlety.weekAverage(days);
        answer = `Subtlety logged: ${subtletyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = subtlety.weekAverage(subtlety.loadSubtlety(learningDir));
        answer = avg
          ? `Your 7-day subtlety average is ${avg.toFixed(1)}/10.`
          : 'No subtlety logged yet. Try "subtlety 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nuance log (web v591).
    const nuanceRequest = nuance.parseNuanceRequest(latestRequest);
    if (nuanceRequest) {
      let answer;
      if (nuanceRequest.action === 'log') {
        const days = nuance.logNuance(learningDir, nuanceRequest.score);
        const avg = nuance.weekAverage(days);
        answer = `Nuance logged: ${nuanceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nuance.weekAverage(nuance.loadNuance(learningDir));
        answer = avg
          ? `Your 7-day nuance average is ${avg.toFixed(1)}/10.`
          : 'No nuance logged yet. Try "nuance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Delicacy log (web v592).
    const delicacyRequest = delicacy.parseDelicacyRequest(latestRequest);
    if (delicacyRequest) {
      let answer;
      if (delicacyRequest.action === 'log') {
        const days = delicacy.logDelicacy(learningDir, delicacyRequest.score);
        const avg = delicacy.weekAverage(days);
        answer = `Delicacy logged: ${delicacyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = delicacy.weekAverage(delicacy.loadDelicacy(learningDir));
        answer = avg
          ? `Your 7-day delicacy average is ${avg.toFixed(1)}/10.`
          : 'No delicacy logged yet. Try "delicacy 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sensitivity Score log (web v593).
    const sensitivity_scoreRequest = sensitivity_score.parseSensitivityScoreRequest(latestRequest);
    if (sensitivity_scoreRequest) {
      let answer;
      if (sensitivity_scoreRequest.action === 'log') {
        const days = sensitivity_score.logSensitivityScore(learningDir, sensitivity_scoreRequest.score);
        const avg = sensitivity_score.weekAverage(days);
        answer = `Sensitivity Score logged: ${sensitivity_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sensitivity_score.weekAverage(sensitivity_score.loadSensitivityScore(learningDir));
        answer = avg
          ? `Your 7-day sensitivity score average is ${avg.toFixed(1)}/10.`
          : 'No sensitivity score logged yet. Try "sensitivity score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Attunement log (web v594).
    const attunementRequest = attunement.parseAttunementRequest(latestRequest);
    if (attunementRequest) {
      let answer;
      if (attunementRequest.action === 'log') {
        const days = attunement.logAttunement(learningDir, attunementRequest.score);
        const avg = attunement.weekAverage(days);
        answer = `Attunement logged: ${attunementRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = attunement.weekAverage(attunement.loadAttunement(learningDir));
        answer = avg
          ? `Your 7-day attunement average is ${avg.toFixed(1)}/10.`
          : 'No attunement logged yet. Try "attunement 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Resonance log (web v595).
    const resonanceRequest = resonance.parseResonanceRequest(latestRequest);
    if (resonanceRequest) {
      let answer;
      if (resonanceRequest.action === 'log') {
        const days = resonance.logResonance(learningDir, resonanceRequest.score);
        const avg = resonance.weekAverage(days);
        answer = `Resonance logged: ${resonanceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = resonance.weekAverage(resonance.loadResonance(learningDir));
        answer = avg
          ? `Your 7-day resonance average is ${avg.toFixed(1)}/10.`
          : 'No resonance logged yet. Try "resonance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Harmony Score log (web v596).
    const harmony_scoreRequest = harmony_score.parseHarmonyScoreRequest(latestRequest);
    if (harmony_scoreRequest) {
      let answer;
      if (harmony_scoreRequest.action === 'log') {
        const days = harmony_score.logHarmonyScore(learningDir, harmony_scoreRequest.score);
        const avg = harmony_score.weekAverage(days);
        answer = `Harmony Score logged: ${harmony_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = harmony_score.weekAverage(harmony_score.loadHarmonyScore(learningDir));
        answer = avg
          ? `Your 7-day harmony score average is ${avg.toFixed(1)}/10.`
          : 'No harmony score logged yet. Try "harmony score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Concord log (web v597).
    const concordRequest = concord.parseConcordRequest(latestRequest);
    if (concordRequest) {
      let answer;
      if (concordRequest.action === 'log') {
        const days = concord.logConcord(learningDir, concordRequest.score);
        const avg = concord.weekAverage(days);
        answer = `Concord logged: ${concordRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = concord.weekAverage(concord.loadConcord(learningDir));
        answer = avg
          ? `Your 7-day concord average is ${avg.toFixed(1)}/10.`
          : 'No concord logged yet. Try "concord 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Unity Score log (web v598).
    const unity_scoreRequest = unity_score.parseUnityScoreRequest(latestRequest);
    if (unity_scoreRequest) {
      let answer;
      if (unity_scoreRequest.action === 'log') {
        const days = unity_score.logUnityScore(learningDir, unity_scoreRequest.score);
        const avg = unity_score.weekAverage(days);
        answer = `Unity Score logged: ${unity_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = unity_score.weekAverage(unity_score.loadUnityScore(learningDir));
        answer = avg
          ? `Your 7-day unity score average is ${avg.toFixed(1)}/10.`
          : 'No unity score logged yet. Try "unity score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Cohesion log (web v599).
    const cohesionRequest = cohesion.parseCohesionRequest(latestRequest);
    if (cohesionRequest) {
      let answer;
      if (cohesionRequest.action === 'log') {
        const days = cohesion.logCohesion(learningDir, cohesionRequest.score);
        const avg = cohesion.weekAverage(days);
        answer = `Cohesion logged: ${cohesionRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = cohesion.weekAverage(cohesion.loadCohesion(learningDir));
        answer = avg
          ? `Your 7-day cohesion average is ${avg.toFixed(1)}/10.`
          : 'No cohesion logged yet. Try "cohesion 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Solidarity log (web v600).
    const solidarityRequest = solidarity.parseSolidarityRequest(latestRequest);
    if (solidarityRequest) {
      let answer;
      if (solidarityRequest.action === 'log') {
        const days = solidarity.logSolidarity(learningDir, solidarityRequest.score);
        const avg = solidarity.weekAverage(days);
        answer = `Solidarity logged: ${solidarityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = solidarity.weekAverage(solidarity.loadSolidarity(learningDir));
        answer = avg
          ? `Your 7-day solidarity average is ${avg.toFixed(1)}/10.`
          : 'No solidarity logged yet. Try "solidarity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fellowship log (web v601).
    const fellowshipRequest = fellowship.parseFellowshipRequest(latestRequest);
    if (fellowshipRequest) {
      let answer;
      if (fellowshipRequest.action === 'log') {
        const days = fellowship.logFellowship(learningDir, fellowshipRequest.score);
        const avg = fellowship.weekAverage(days);
        answer = `Fellowship logged: ${fellowshipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fellowship.weekAverage(fellowship.loadFellowship(learningDir));
        answer = avg
          ? `Your 7-day fellowship average is ${avg.toFixed(1)}/10.`
          : 'No fellowship logged yet. Try "fellowship 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Camaraderie log (web v602).
    const camaraderieRequest = camaraderie.parseCamaraderieRequest(latestRequest);
    if (camaraderieRequest) {
      let answer;
      if (camaraderieRequest.action === 'log') {
        const days = camaraderie.logCamaraderie(learningDir, camaraderieRequest.score);
        const avg = camaraderie.weekAverage(days);
        answer = `Camaraderie logged: ${camaraderieRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = camaraderie.weekAverage(camaraderie.loadCamaraderie(learningDir));
        answer = avg
          ? `Your 7-day camaraderie average is ${avg.toFixed(1)}/10.`
          : 'No camaraderie logged yet. Try "camaraderie 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Companionship log (web v603).
    const companionshipRequest = companionship.parseCompanionshipRequest(latestRequest);
    if (companionshipRequest) {
      let answer;
      if (companionshipRequest.action === 'log') {
        const days = companionship.logCompanionship(learningDir, companionshipRequest.score);
        const avg = companionship.weekAverage(days);
        answer = `Companionship logged: ${companionshipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = companionship.weekAverage(companionship.loadCompanionship(learningDir));
        answer = avg
          ? `Your 7-day companionship average is ${avg.toFixed(1)}/10.`
          : 'No companionship logged yet. Try "companionship 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Togetherness log (web v604).
    const togethernessRequest = togetherness.parseTogethernessRequest(latestRequest);
    if (togethernessRequest) {
      let answer;
      if (togethernessRequest.action === 'log') {
        const days = togetherness.logTogetherness(learningDir, togethernessRequest.score);
        const avg = togetherness.weekAverage(days);
        answer = `Togetherness logged: ${togethernessRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = togetherness.weekAverage(togetherness.loadTogetherness(learningDir));
        answer = avg
          ? `Your 7-day togetherness average is ${avg.toFixed(1)}/10.`
          : 'No togetherness logged yet. Try "togetherness 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Kinship log (web v605).
    const kinshipRequest = kinship.parseKinshipRequest(latestRequest);
    if (kinshipRequest) {
      let answer;
      if (kinshipRequest.action === 'log') {
        const days = kinship.logKinship(learningDir, kinshipRequest.score);
        const avg = kinship.weekAverage(days);
        answer = `Kinship logged: ${kinshipRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = kinship.weekAverage(kinship.loadKinship(learningDir));
        answer = avg
          ? `Your 7-day kinship average is ${avg.toFixed(1)}/10.`
          : 'No kinship logged yet. Try "kinship 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Brotherhood log (web v606).
    const brotherhoodRequest = brotherhood.parseBrotherhoodRequest(latestRequest);
    if (brotherhoodRequest) {
      let answer;
      if (brotherhoodRequest.action === 'log') {
        const days = brotherhood.logBrotherhood(learningDir, brotherhoodRequest.score);
        const avg = brotherhood.weekAverage(days);
        answer = `Brotherhood logged: ${brotherhoodRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = brotherhood.weekAverage(brotherhood.loadBrotherhood(learningDir));
        answer = avg
          ? `Your 7-day brotherhood average is ${avg.toFixed(1)}/10.`
          : 'No brotherhood logged yet. Try "brotherhood 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sisterhood log (web v607).
    const sisterhoodRequest = sisterhood.parseSisterhoodRequest(latestRequest);
    if (sisterhoodRequest) {
      let answer;
      if (sisterhoodRequest.action === 'log') {
        const days = sisterhood.logSisterhood(learningDir, sisterhoodRequest.score);
        const avg = sisterhood.weekAverage(days);
        answer = `Sisterhood logged: ${sisterhoodRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sisterhood.weekAverage(sisterhood.loadSisterhood(learningDir));
        answer = avg
          ? `Your 7-day sisterhood average is ${avg.toFixed(1)}/10.`
          : 'No sisterhood logged yet. Try "sisterhood 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Neighbour Score log (web v608).
    const neighbour_scoreRequest = neighbour_score.parseNeighbourScoreRequest(latestRequest);
    if (neighbour_scoreRequest) {
      let answer;
      if (neighbour_scoreRequest.action === 'log') {
        const days = neighbour_score.logNeighbourScore(learningDir, neighbour_scoreRequest.score);
        const avg = neighbour_score.weekAverage(days);
        answer = `Neighbour Score logged: ${neighbour_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = neighbour_score.weekAverage(neighbour_score.loadNeighbourScore(learningDir));
        answer = avg
          ? `Your 7-day neighbour score average is ${avg.toFixed(1)}/10.`
          : 'No neighbour score logged yet. Try "neighbour score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Village Score log (web v609).
    const village_scoreRequest = village_score.parseVillageScoreRequest(latestRequest);
    if (village_scoreRequest) {
      let answer;
      if (village_scoreRequest.action === 'log') {
        const days = village_score.logVillageScore(learningDir, village_scoreRequest.score);
        const avg = village_score.weekAverage(days);
        answer = `Village Score logged: ${village_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = village_score.weekAverage(village_score.loadVillageScore(learningDir));
        answer = avg
          ? `Your 7-day village score average is ${avg.toFixed(1)}/10.`
          : 'No village score logged yet. Try "village score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Town Score log (web v610).
    const town_scoreRequest = town_score.parseTownScoreRequest(latestRequest);
    if (town_scoreRequest) {
      let answer;
      if (town_scoreRequest.action === 'log') {
        const days = town_score.logTownScore(learningDir, town_scoreRequest.score);
        const avg = town_score.weekAverage(days);
        answer = `Town Score logged: ${town_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = town_score.weekAverage(town_score.loadTownScore(learningDir));
        answer = avg
          ? `Your 7-day town score average is ${avg.toFixed(1)}/10.`
          : 'No town score logged yet. Try "town score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // City Score log (web v611).
    const city_scoreRequest = city_score.parseCityScoreRequest(latestRequest);
    if (city_scoreRequest) {
      let answer;
      if (city_scoreRequest.action === 'log') {
        const days = city_score.logCityScore(learningDir, city_scoreRequest.score);
        const avg = city_score.weekAverage(days);
        answer = `City Score logged: ${city_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = city_score.weekAverage(city_score.loadCityScore(learningDir));
        answer = avg
          ? `Your 7-day city score average is ${avg.toFixed(1)}/10.`
          : 'No city score logged yet. Try "city score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Country Score log (web v612).
    const country_scoreRequest = country_score.parseCountryScoreRequest(latestRequest);
    if (country_scoreRequest) {
      let answer;
      if (country_scoreRequest.action === 'log') {
        const days = country_score.logCountryScore(learningDir, country_scoreRequest.score);
        const avg = country_score.weekAverage(days);
        answer = `Country Score logged: ${country_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = country_score.weekAverage(country_score.loadCountryScore(learningDir));
        answer = avg
          ? `Your 7-day country score average is ${avg.toFixed(1)}/10.`
          : 'No country score logged yet. Try "country score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // World Score log (web v613).
    const world_scoreRequest = world_score.parseWorldScoreRequest(latestRequest);
    if (world_scoreRequest) {
      let answer;
      if (world_scoreRequest.action === 'log') {
        const days = world_score.logWorldScore(learningDir, world_scoreRequest.score);
        const avg = world_score.weekAverage(days);
        answer = `World Score logged: ${world_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = world_score.weekAverage(world_score.loadWorldScore(learningDir));
        answer = avg
          ? `Your 7-day world score average is ${avg.toFixed(1)}/10.`
          : 'No world score logged yet. Try "world score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Earth Score log (web v614).
    const earth_scoreRequest = earth_score.parseEarthScoreRequest(latestRequest);
    if (earth_scoreRequest) {
      let answer;
      if (earth_scoreRequest.action === 'log') {
        const days = earth_score.logEarthScore(learningDir, earth_scoreRequest.score);
        const avg = earth_score.weekAverage(days);
        answer = `Earth Score logged: ${earth_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = earth_score.weekAverage(earth_score.loadEarthScore(learningDir));
        answer = avg
          ? `Your 7-day earth score average is ${avg.toFixed(1)}/10.`
          : 'No earth score logged yet. Try "earth score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Nature Score log (web v615).
    const nature_scoreRequest = nature_score.parseNatureScoreRequest(latestRequest);
    if (nature_scoreRequest) {
      let answer;
      if (nature_scoreRequest.action === 'log') {
        const days = nature_score.logNatureScore(learningDir, nature_scoreRequest.score);
        const avg = nature_score.weekAverage(days);
        answer = `Nature Score logged: ${nature_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = nature_score.weekAverage(nature_score.loadNatureScore(learningDir));
        answer = avg
          ? `Your 7-day nature score average is ${avg.toFixed(1)}/10.`
          : 'No nature score logged yet. Try "nature score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ocean Score log (web v616).
    const ocean_scoreRequest = ocean_score.parseOceanScoreRequest(latestRequest);
    if (ocean_scoreRequest) {
      let answer;
      if (ocean_scoreRequest.action === 'log') {
        const days = ocean_score.logOceanScore(learningDir, ocean_scoreRequest.score);
        const avg = ocean_score.weekAverage(days);
        answer = `Ocean Score logged: ${ocean_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ocean_score.weekAverage(ocean_score.loadOceanScore(learningDir));
        answer = avg
          ? `Your 7-day ocean score average is ${avg.toFixed(1)}/10.`
          : 'No ocean score logged yet. Try "ocean score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Forest Score log (web v617).
    const forest_scoreRequest = forest_score.parseForestScoreRequest(latestRequest);
    if (forest_scoreRequest) {
      let answer;
      if (forest_scoreRequest.action === 'log') {
        const days = forest_score.logForestScore(learningDir, forest_scoreRequest.score);
        const avg = forest_score.weekAverage(days);
        answer = `Forest Score logged: ${forest_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = forest_score.weekAverage(forest_score.loadForestScore(learningDir));
        answer = avg
          ? `Your 7-day forest score average is ${avg.toFixed(1)}/10.`
          : 'No forest score logged yet. Try "forest score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Garden Score log (web v618).
    const garden_scoreRequest = garden_score.parseGardenScoreRequest(latestRequest);
    if (garden_scoreRequest) {
      let answer;
      if (garden_scoreRequest.action === 'log') {
        const days = garden_score.logGardenScore(learningDir, garden_scoreRequest.score);
        const avg = garden_score.weekAverage(days);
        answer = `Garden Score logged: ${garden_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = garden_score.weekAverage(garden_score.loadGardenScore(learningDir));
        answer = avg
          ? `Your 7-day garden score average is ${avg.toFixed(1)}/10.`
          : 'No garden score logged yet. Try "garden score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // River Score log (web v619).
    const river_scoreRequest = river_score.parseRiverScoreRequest(latestRequest);
    if (river_scoreRequest) {
      let answer;
      if (river_scoreRequest.action === 'log') {
        const days = river_score.logRiverScore(learningDir, river_scoreRequest.score);
        const avg = river_score.weekAverage(days);
        answer = `River Score logged: ${river_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = river_score.weekAverage(river_score.loadRiverScore(learningDir));
        answer = avg
          ? `Your 7-day river score average is ${avg.toFixed(1)}/10.`
          : 'No river score logged yet. Try "river score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mountain Score log (web v620).
    const mountain_scoreRequest = mountain_score.parseMountainScoreRequest(latestRequest);
    if (mountain_scoreRequest) {
      let answer;
      if (mountain_scoreRequest.action === 'log') {
        const days = mountain_score.logMountainScore(learningDir, mountain_scoreRequest.score);
        const avg = mountain_score.weekAverage(days);
        answer = `Mountain Score logged: ${mountain_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mountain_score.weekAverage(mountain_score.loadMountainScore(learningDir));
        answer = avg
          ? `Your 7-day mountain score average is ${avg.toFixed(1)}/10.`
          : 'No mountain score logged yet. Try "mountain score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sky Score log (web v621).
    const sky_scoreRequest = sky_score.parseSkyScoreRequest(latestRequest);
    if (sky_scoreRequest) {
      let answer;
      if (sky_scoreRequest.action === 'log') {
        const days = sky_score.logSkyScore(learningDir, sky_scoreRequest.score);
        const avg = sky_score.weekAverage(days);
        answer = `Sky Score logged: ${sky_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sky_score.weekAverage(sky_score.loadSkyScore(learningDir));
        answer = avg
          ? `Your 7-day sky score average is ${avg.toFixed(1)}/10.`
          : 'No sky score logged yet. Try "sky score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sun Score log (web v622).
    const sun_scoreRequest = sun_score.parseSunScoreRequest(latestRequest);
    if (sun_scoreRequest) {
      let answer;
      if (sun_scoreRequest.action === 'log') {
        const days = sun_score.logSunScore(learningDir, sun_scoreRequest.score);
        const avg = sun_score.weekAverage(days);
        answer = `Sun Score logged: ${sun_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sun_score.weekAverage(sun_score.loadSunScore(learningDir));
        answer = avg
          ? `Your 7-day sun score average is ${avg.toFixed(1)}/10.`
          : 'No sun score logged yet. Try "sun score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Moon Score log (web v623).
    const moon_scoreRequest = moon_score.parseMoonScoreRequest(latestRequest);
    if (moon_scoreRequest) {
      let answer;
      if (moon_scoreRequest.action === 'log') {
        const days = moon_score.logMoonScore(learningDir, moon_scoreRequest.score);
        const avg = moon_score.weekAverage(days);
        answer = `Moon Score logged: ${moon_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = moon_score.weekAverage(moon_score.loadMoonScore(learningDir));
        answer = avg
          ? `Your 7-day moon score average is ${avg.toFixed(1)}/10.`
          : 'No moon score logged yet. Try "moon score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Star Score log (web v624).
    const star_scoreRequest = star_score.parseStarScoreRequest(latestRequest);
    if (star_scoreRequest) {
      let answer;
      if (star_scoreRequest.action === 'log') {
        const days = star_score.logStarScore(learningDir, star_scoreRequest.score);
        const avg = star_score.weekAverage(days);
        answer = `Star Score logged: ${star_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = star_score.weekAverage(star_score.loadStarScore(learningDir));
        answer = avg
          ? `Your 7-day star score average is ${avg.toFixed(1)}/10.`
          : 'No star score logged yet. Try "star score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Rain Score log (web v625).
    const rain_scoreRequest = rain_score.parseRainScoreRequest(latestRequest);
    if (rain_scoreRequest) {
      let answer;
      if (rain_scoreRequest.action === 'log') {
        const days = rain_score.logRainScore(learningDir, rain_scoreRequest.score);
        const avg = rain_score.weekAverage(days);
        answer = `Rain Score logged: ${rain_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = rain_score.weekAverage(rain_score.loadRainScore(learningDir));
        answer = avg
          ? `Your 7-day rain score average is ${avg.toFixed(1)}/10.`
          : 'No rain score logged yet. Try "rain score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Wind Score log (web v626).
    const wind_scoreRequest = wind_score.parseWindScoreRequest(latestRequest);
    if (wind_scoreRequest) {
      let answer;
      if (wind_scoreRequest.action === 'log') {
        const days = wind_score.logWindScore(learningDir, wind_scoreRequest.score);
        const avg = wind_score.weekAverage(days);
        answer = `Wind Score logged: ${wind_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = wind_score.weekAverage(wind_score.loadWindScore(learningDir));
        answer = avg
          ? `Your 7-day wind score average is ${avg.toFixed(1)}/10.`
          : 'No wind score logged yet. Try "wind score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Snow Score log (web v627).
    const snow_scoreRequest = snow_score.parseSnowScoreRequest(latestRequest);
    if (snow_scoreRequest) {
      let answer;
      if (snow_scoreRequest.action === 'log') {
        const days = snow_score.logSnowScore(learningDir, snow_scoreRequest.score);
        const avg = snow_score.weekAverage(days);
        answer = `Snow Score logged: ${snow_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = snow_score.weekAverage(snow_score.loadSnowScore(learningDir));
        answer = avg
          ? `Your 7-day snow score average is ${avg.toFixed(1)}/10.`
          : 'No snow score logged yet. Try "snow score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Cloud Score log (web v628).
    const cloud_scoreRequest = cloud_score.parseCloudScoreRequest(latestRequest);
    if (cloud_scoreRequest) {
      let answer;
      if (cloud_scoreRequest.action === 'log') {
        const days = cloud_score.logCloudScore(learningDir, cloud_scoreRequest.score);
        const avg = cloud_score.weekAverage(days);
        answer = `Cloud Score logged: ${cloud_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = cloud_score.weekAverage(cloud_score.loadCloudScore(learningDir));
        answer = avg
          ? `Your 7-day cloud score average is ${avg.toFixed(1)}/10.`
          : 'No cloud score logged yet. Try "cloud score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Storm Score log (web v629).
    const storm_scoreRequest = storm_score.parseStormScoreRequest(latestRequest);
    if (storm_scoreRequest) {
      let answer;
      if (storm_scoreRequest.action === 'log') {
        const days = storm_score.logStormScore(learningDir, storm_scoreRequest.score);
        const avg = storm_score.weekAverage(days);
        answer = `Storm Score logged: ${storm_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = storm_score.weekAverage(storm_score.loadStormScore(learningDir));
        answer = avg
          ? `Your 7-day storm score average is ${avg.toFixed(1)}/10.`
          : 'No storm score logged yet. Try "storm score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Thunder Score log (web v630).
    const thunder_scoreRequest = thunder_score.parseThunderScoreRequest(latestRequest);
    if (thunder_scoreRequest) {
      let answer;
      if (thunder_scoreRequest.action === 'log') {
        const days = thunder_score.logThunderScore(learningDir, thunder_scoreRequest.score);
        const avg = thunder_score.weekAverage(days);
        answer = `Thunder Score logged: ${thunder_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = thunder_score.weekAverage(thunder_score.loadThunderScore(learningDir));
        answer = avg
          ? `Your 7-day thunder score average is ${avg.toFixed(1)}/10.`
          : 'No thunder score logged yet. Try "thunder score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Lightning Score log (web v631).
    const lightning_scoreRequest = lightning_score.parseLightningScoreRequest(latestRequest);
    if (lightning_scoreRequest) {
      let answer;
      if (lightning_scoreRequest.action === 'log') {
        const days = lightning_score.logLightningScore(learningDir, lightning_scoreRequest.score);
        const avg = lightning_score.weekAverage(days);
        answer = `Lightning Score logged: ${lightning_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = lightning_score.weekAverage(lightning_score.loadLightningScore(learningDir));
        answer = avg
          ? `Your 7-day lightning score average is ${avg.toFixed(1)}/10.`
          : 'No lightning score logged yet. Try "lightning score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Rainbow Score log (web v632).
    const rainbow_scoreRequest = rainbow_score.parseRainbowScoreRequest(latestRequest);
    if (rainbow_scoreRequest) {
      let answer;
      if (rainbow_scoreRequest.action === 'log') {
        const days = rainbow_score.logRainbowScore(learningDir, rainbow_scoreRequest.score);
        const avg = rainbow_score.weekAverage(days);
        answer = `Rainbow Score logged: ${rainbow_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = rainbow_score.weekAverage(rainbow_score.loadRainbowScore(learningDir));
        answer = avg
          ? `Your 7-day rainbow score average is ${avg.toFixed(1)}/10.`
          : 'No rainbow score logged yet. Try "rainbow score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sunrise Score log (web v633).
    const sunrise_scoreRequest = sunrise_score.parseSunriseScoreRequest(latestRequest);
    if (sunrise_scoreRequest) {
      let answer;
      if (sunrise_scoreRequest.action === 'log') {
        const days = sunrise_score.logSunriseScore(learningDir, sunrise_scoreRequest.score);
        const avg = sunrise_score.weekAverage(days);
        answer = `Sunrise Score logged: ${sunrise_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sunrise_score.weekAverage(sunrise_score.loadSunriseScore(learningDir));
        answer = avg
          ? `Your 7-day sunrise score average is ${avg.toFixed(1)}/10.`
          : 'No sunrise score logged yet. Try "sunrise score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sunset Score log (web v634).
    const sunset_scoreRequest = sunset_score.parseSunsetScoreRequest(latestRequest);
    if (sunset_scoreRequest) {
      let answer;
      if (sunset_scoreRequest.action === 'log') {
        const days = sunset_score.logSunsetScore(learningDir, sunset_scoreRequest.score);
        const avg = sunset_score.weekAverage(days);
        answer = `Sunset Score logged: ${sunset_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sunset_score.weekAverage(sunset_score.loadSunsetScore(learningDir));
        answer = avg
          ? `Your 7-day sunset score average is ${avg.toFixed(1)}/10.`
          : 'No sunset score logged yet. Try "sunset score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Dawn Score log (web v635).
    const dawn_scoreRequest = dawn_score.parseDawnScoreRequest(latestRequest);
    if (dawn_scoreRequest) {
      let answer;
      if (dawn_scoreRequest.action === 'log') {
        const days = dawn_score.logDawnScore(learningDir, dawn_scoreRequest.score);
        const avg = dawn_score.weekAverage(days);
        answer = `Dawn Score logged: ${dawn_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = dawn_score.weekAverage(dawn_score.loadDawnScore(learningDir));
        answer = avg
          ? `Your 7-day dawn score average is ${avg.toFixed(1)}/10.`
          : 'No dawn score logged yet. Try "dawn score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Dusk Score log (web v636).
    const dusk_scoreRequest = dusk_score.parseDuskScoreRequest(latestRequest);
    if (dusk_scoreRequest) {
      let answer;
      if (dusk_scoreRequest.action === 'log') {
        const days = dusk_score.logDuskScore(learningDir, dusk_scoreRequest.score);
        const avg = dusk_score.weekAverage(days);
        answer = `Dusk Score logged: ${dusk_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = dusk_score.weekAverage(dusk_score.loadDuskScore(learningDir));
        answer = avg
          ? `Your 7-day dusk score average is ${avg.toFixed(1)}/10.`
          : 'No dusk score logged yet. Try "dusk score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Twilight log (web v637).
    const twilightRequest = twilight.parseTwilightRequest(latestRequest);
    if (twilightRequest) {
      let answer;
      if (twilightRequest.action === 'log') {
        const days = twilight.logTwilight(learningDir, twilightRequest.score);
        const avg = twilight.weekAverage(days);
        answer = `Twilight logged: ${twilightRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = twilight.weekAverage(twilight.loadTwilight(learningDir));
        answer = avg
          ? `Your 7-day twilight average is ${avg.toFixed(1)}/10.`
          : 'No twilight logged yet. Try "twilight 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Daylight Score log (web v638).
    const daylight_scoreRequest = daylight_score.parseDaylightScoreRequest(latestRequest);
    if (daylight_scoreRequest) {
      let answer;
      if (daylight_scoreRequest.action === 'log') {
        const days = daylight_score.logDaylightScore(learningDir, daylight_scoreRequest.score);
        const avg = daylight_score.weekAverage(days);
        answer = `Daylight Score logged: ${daylight_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = daylight_score.weekAverage(daylight_score.loadDaylightScore(learningDir));
        answer = avg
          ? `Your 7-day daylight score average is ${avg.toFixed(1)}/10.`
          : 'No daylight score logged yet. Try "daylight score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Morning Score log (web v639).
    const morning_scoreRequest = morning_score.parseMorningScoreRequest(latestRequest);
    if (morning_scoreRequest) {
      let answer;
      if (morning_scoreRequest.action === 'log') {
        const days = morning_score.logMorningScore(learningDir, morning_scoreRequest.score);
        const avg = morning_score.weekAverage(days);
        answer = `Morning Score logged: ${morning_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = morning_score.weekAverage(morning_score.loadMorningScore(learningDir));
        answer = avg
          ? `Your 7-day morning score average is ${avg.toFixed(1)}/10.`
          : 'No morning score logged yet. Try "morning score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Evening Score log (web v640).
    const evening_scoreRequest = evening_score.parseEveningScoreRequest(latestRequest);
    if (evening_scoreRequest) {
      let answer;
      if (evening_scoreRequest.action === 'log') {
        const days = evening_score.logEveningScore(learningDir, evening_scoreRequest.score);
        const avg = evening_score.weekAverage(days);
        answer = `Evening Score logged: ${evening_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = evening_score.weekAverage(evening_score.loadEveningScore(learningDir));
        answer = avg
          ? `Your 7-day evening score average is ${avg.toFixed(1)}/10.`
          : 'No evening score logged yet. Try "evening score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Night Score log (web v641).
    const night_scoreRequest = night_score.parseNightScoreRequest(latestRequest);
    if (night_scoreRequest) {
      let answer;
      if (night_scoreRequest.action === 'log') {
        const days = night_score.logNightScore(learningDir, night_scoreRequest.score);
        const avg = night_score.weekAverage(days);
        answer = `Night Score logged: ${night_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = night_score.weekAverage(night_score.loadNightScore(learningDir));
        answer = avg
          ? `Your 7-day night score average is ${avg.toFixed(1)}/10.`
          : 'No night score logged yet. Try "night score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Midday Score log (web v642).
    const midday_scoreRequest = midday_score.parseMiddayScoreRequest(latestRequest);
    if (midday_scoreRequest) {
      let answer;
      if (midday_scoreRequest.action === 'log') {
        const days = midday_score.logMiddayScore(learningDir, midday_scoreRequest.score);
        const avg = midday_score.weekAverage(days);
        answer = `Midday Score logged: ${midday_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = midday_score.weekAverage(midday_score.loadMiddayScore(learningDir));
        answer = avg
          ? `Your 7-day midday score average is ${avg.toFixed(1)}/10.`
          : 'No midday score logged yet. Try "midday score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Midnight Score log (web v643).
    const midnight_scoreRequest = midnight_score.parseMidnightScoreRequest(latestRequest);
    if (midnight_scoreRequest) {
      let answer;
      if (midnight_scoreRequest.action === 'log') {
        const days = midnight_score.logMidnightScore(learningDir, midnight_scoreRequest.score);
        const avg = midnight_score.weekAverage(days);
        answer = `Midnight Score logged: ${midnight_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = midnight_score.weekAverage(midnight_score.loadMidnightScore(learningDir));
        answer = avg
          ? `Your 7-day midnight score average is ${avg.toFixed(1)}/10.`
          : 'No midnight score logged yet. Try "midnight score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Afternoon Score log (web v644).
    const afternoon_scoreRequest = afternoon_score.parseAfternoonScoreRequest(latestRequest);
    if (afternoon_scoreRequest) {
      let answer;
      if (afternoon_scoreRequest.action === 'log') {
        const days = afternoon_score.logAfternoonScore(learningDir, afternoon_scoreRequest.score);
        const avg = afternoon_score.weekAverage(days);
        answer = `Afternoon Score logged: ${afternoon_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = afternoon_score.weekAverage(afternoon_score.loadAfternoonScore(learningDir));
        answer = avg
          ? `Your 7-day afternoon score average is ${avg.toFixed(1)}/10.`
          : 'No afternoon score logged yet. Try "afternoon score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Spring Score log (web v645).
    const spring_scoreRequest = spring_score.parseSpringScoreRequest(latestRequest);
    if (spring_scoreRequest) {
      let answer;
      if (spring_scoreRequest.action === 'log') {
        const days = spring_score.logSpringScore(learningDir, spring_scoreRequest.score);
        const avg = spring_score.weekAverage(days);
        answer = `Spring Score logged: ${spring_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = spring_score.weekAverage(spring_score.loadSpringScore(learningDir));
        answer = avg
          ? `Your 7-day spring score average is ${avg.toFixed(1)}/10.`
          : 'No spring score logged yet. Try "spring score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Summer Score log (web v646).
    const summer_scoreRequest = summer_score.parseSummerScoreRequest(latestRequest);
    if (summer_scoreRequest) {
      let answer;
      if (summer_scoreRequest.action === 'log') {
        const days = summer_score.logSummerScore(learningDir, summer_scoreRequest.score);
        const avg = summer_score.weekAverage(days);
        answer = `Summer Score logged: ${summer_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = summer_score.weekAverage(summer_score.loadSummerScore(learningDir));
        answer = avg
          ? `Your 7-day summer score average is ${avg.toFixed(1)}/10.`
          : 'No summer score logged yet. Try "summer score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Autumn Score log (web v647).
    const autumn_scoreRequest = autumn_score.parseAutumnScoreRequest(latestRequest);
    if (autumn_scoreRequest) {
      let answer;
      if (autumn_scoreRequest.action === 'log') {
        const days = autumn_score.logAutumnScore(learningDir, autumn_scoreRequest.score);
        const avg = autumn_score.weekAverage(days);
        answer = `Autumn Score logged: ${autumn_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = autumn_score.weekAverage(autumn_score.loadAutumnScore(learningDir));
        answer = avg
          ? `Your 7-day autumn score average is ${avg.toFixed(1)}/10.`
          : 'No autumn score logged yet. Try "autumn score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Winter Score log (web v648).
    const winter_scoreRequest = winter_score.parseWinterScoreRequest(latestRequest);
    if (winter_scoreRequest) {
      let answer;
      if (winter_scoreRequest.action === 'log') {
        const days = winter_score.logWinterScore(learningDir, winter_scoreRequest.score);
        const avg = winter_score.weekAverage(days);
        answer = `Winter Score logged: ${winter_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = winter_score.weekAverage(winter_score.loadWinterScore(learningDir));
        answer = avg
          ? `Your 7-day winter score average is ${avg.toFixed(1)}/10.`
          : 'No winter score logged yet. Try "winter score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Season Score log (web v649).
    const season_scoreRequest = season_score.parseSeasonScoreRequest(latestRequest);
    if (season_scoreRequest) {
      let answer;
      if (season_scoreRequest.action === 'log') {
        const days = season_score.logSeasonScore(learningDir, season_scoreRequest.score);
        const avg = season_score.weekAverage(days);
        answer = `Season Score logged: ${season_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = season_score.weekAverage(season_score.loadSeasonScore(learningDir));
        answer = avg
          ? `Your 7-day season score average is ${avg.toFixed(1)}/10.`
          : 'No season score logged yet. Try "season score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Weather Score log (web v650).
    const weather_scoreRequest = weather_score.parseWeatherScoreRequest(latestRequest);
    if (weather_scoreRequest) {
      let answer;
      if (weather_scoreRequest.action === 'log') {
        const days = weather_score.logWeatherScore(learningDir, weather_scoreRequest.score);
        const avg = weather_score.weekAverage(days);
        answer = `Weather Score logged: ${weather_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = weather_score.weekAverage(weather_score.loadWeatherScore(learningDir));
        answer = avg
          ? `Your 7-day weather score average is ${avg.toFixed(1)}/10.`
          : 'No weather score logged yet. Try "weather score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Climate Score log (web v651).
    const climate_scoreRequest = climate_score.parseClimateScoreRequest(latestRequest);
    if (climate_scoreRequest) {
      let answer;
      if (climate_scoreRequest.action === 'log') {
        const days = climate_score.logClimateScore(learningDir, climate_scoreRequest.score);
        const avg = climate_score.weekAverage(days);
        answer = `Climate Score logged: ${climate_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = climate_score.weekAverage(climate_score.loadClimateScore(learningDir));
        answer = avg
          ? `Your 7-day climate score average is ${avg.toFixed(1)}/10.`
          : 'No climate score logged yet. Try "climate score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Temperature Score log (web v652).
    const temperature_scoreRequest = temperature_score.parseTemperatureScoreRequest(latestRequest);
    if (temperature_scoreRequest) {
      let answer;
      if (temperature_scoreRequest.action === 'log') {
        const days = temperature_score.logTemperatureScore(learningDir, temperature_scoreRequest.score);
        const avg = temperature_score.weekAverage(days);
        answer = `Temperature Score logged: ${temperature_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = temperature_score.weekAverage(temperature_score.loadTemperatureScore(learningDir));
        answer = avg
          ? `Your 7-day temperature score average is ${avg.toFixed(1)}/10.`
          : 'No temperature score logged yet. Try "temperature score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Humidity Score log (web v653).
    const humidity_scoreRequest = humidity_score.parseHumidityScoreRequest(latestRequest);
    if (humidity_scoreRequest) {
      let answer;
      if (humidity_scoreRequest.action === 'log') {
        const days = humidity_score.logHumidityScore(learningDir, humidity_scoreRequest.score);
        const avg = humidity_score.weekAverage(days);
        answer = `Humidity Score logged: ${humidity_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = humidity_score.weekAverage(humidity_score.loadHumidityScore(learningDir));
        answer = avg
          ? `Your 7-day humidity score average is ${avg.toFixed(1)}/10.`
          : 'No humidity score logged yet. Try "humidity score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Breeze Score log (web v654).
    const breeze_scoreRequest = breeze_score.parseBreezeScoreRequest(latestRequest);
    if (breeze_scoreRequest) {
      let answer;
      if (breeze_scoreRequest.action === 'log') {
        const days = breeze_score.logBreezeScore(learningDir, breeze_scoreRequest.score);
        const avg = breeze_score.weekAverage(days);
        answer = `Breeze Score logged: ${breeze_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = breeze_score.weekAverage(breeze_score.loadBreezeScore(learningDir));
        answer = avg
          ? `Your 7-day breeze score average is ${avg.toFixed(1)}/10.`
          : 'No breeze score logged yet. Try "breeze score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Frost Score log (web v655).
    const frost_scoreRequest = frost_score.parseFrostScoreRequest(latestRequest);
    if (frost_scoreRequest) {
      let answer;
      if (frost_scoreRequest.action === 'log') {
        const days = frost_score.logFrostScore(learningDir, frost_scoreRequest.score);
        const avg = frost_score.weekAverage(days);
        answer = `Frost Score logged: ${frost_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = frost_score.weekAverage(frost_score.loadFrostScore(learningDir));
        answer = avg
          ? `Your 7-day frost score average is ${avg.toFixed(1)}/10.`
          : 'No frost score logged yet. Try "frost score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Dew Score log (web v656).
    const dew_scoreRequest = dew_score.parseDewScoreRequest(latestRequest);
    if (dew_scoreRequest) {
      let answer;
      if (dew_scoreRequest.action === 'log') {
        const days = dew_score.logDewScore(learningDir, dew_scoreRequest.score);
        const avg = dew_score.weekAverage(days);
        answer = `Dew Score logged: ${dew_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = dew_score.weekAverage(dew_score.loadDewScore(learningDir));
        answer = avg
          ? `Your 7-day dew score average is ${avg.toFixed(1)}/10.`
          : 'No dew score logged yet. Try "dew score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Mist Score log (web v657).
    const mist_scoreRequest = mist_score.parseMistScoreRequest(latestRequest);
    if (mist_scoreRequest) {
      let answer;
      if (mist_scoreRequest.action === 'log') {
        const days = mist_score.logMistScore(learningDir, mist_scoreRequest.score);
        const avg = mist_score.weekAverage(days);
        answer = `Mist Score logged: ${mist_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = mist_score.weekAverage(mist_score.loadMistScore(learningDir));
        answer = avg
          ? `Your 7-day mist score average is ${avg.toFixed(1)}/10.`
          : 'No mist score logged yet. Try "mist score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Fog Score log (web v658).
    const fog_scoreRequest = fog_score.parseFogScoreRequest(latestRequest);
    if (fog_scoreRequest) {
      let answer;
      if (fog_scoreRequest.action === 'log') {
        const days = fog_score.logFogScore(learningDir, fog_scoreRequest.score);
        const avg = fog_score.weekAverage(days);
        answer = `Fog Score logged: ${fog_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = fog_score.weekAverage(fog_score.loadFogScore(learningDir));
        answer = avg
          ? `Your 7-day fog score average is ${avg.toFixed(1)}/10.`
          : 'No fog score logged yet. Try "fog score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Hail Score log (web v659).
    const hail_scoreRequest = hail_score.parseHailScoreRequest(latestRequest);
    if (hail_scoreRequest) {
      let answer;
      if (hail_scoreRequest.action === 'log') {
        const days = hail_score.logHailScore(learningDir, hail_scoreRequest.score);
        const avg = hail_score.weekAverage(days);
        answer = `Hail Score logged: ${hail_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = hail_score.weekAverage(hail_score.loadHailScore(learningDir));
        answer = avg
          ? `Your 7-day hail score average is ${avg.toFixed(1)}/10.`
          : 'No hail score logged yet. Try "hail score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Shade Score log (web v660).
    const shade_scoreRequest = shade_score.parseShadeScoreRequest(latestRequest);
    if (shade_scoreRequest) {
      let answer;
      if (shade_scoreRequest.action === 'log') {
        const days = shade_score.logShadeScore(learningDir, shade_scoreRequest.score);
        const avg = shade_score.weekAverage(days);
        answer = `Shade Score logged: ${shade_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = shade_score.weekAverage(shade_score.loadShadeScore(learningDir));
        answer = avg
          ? `Your 7-day shade score average is ${avg.toFixed(1)}/10.`
          : 'No shade score logged yet. Try "shade score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Light Score log (web v661).
    const light_scoreRequest = light_score.parseLightScoreRequest(latestRequest);
    if (light_scoreRequest) {
      let answer;
      if (light_scoreRequest.action === 'log') {
        const days = light_score.logLightScore(learningDir, light_scoreRequest.score);
        const avg = light_score.weekAverage(days);
        answer = `Light Score logged: ${light_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = light_score.weekAverage(light_score.loadLightScore(learningDir));
        answer = avg
          ? `Your 7-day light score average is ${avg.toFixed(1)}/10.`
          : 'No light score logged yet. Try "light score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Glow Score log (web v662).
    const glow_scoreRequest = glow_score.parseGlowScoreRequest(latestRequest);
    if (glow_scoreRequest) {
      let answer;
      if (glow_scoreRequest.action === 'log') {
        const days = glow_score.logGlowScore(learningDir, glow_scoreRequest.score);
        const avg = glow_score.weekAverage(days);
        answer = `Glow Score logged: ${glow_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = glow_score.weekAverage(glow_score.loadGlowScore(learningDir));
        answer = avg
          ? `Your 7-day glow score average is ${avg.toFixed(1)}/10.`
          : 'No glow score logged yet. Try "glow score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Sparkle Score log (web v663).
    const sparkle_scoreRequest = sparkle_score.parseSparkleScoreRequest(latestRequest);
    if (sparkle_scoreRequest) {
      let answer;
      if (sparkle_scoreRequest.action === 'log') {
        const days = sparkle_score.logSparkleScore(learningDir, sparkle_scoreRequest.score);
        const avg = sparkle_score.weekAverage(days);
        answer = `Sparkle Score logged: ${sparkle_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = sparkle_score.weekAverage(sparkle_score.loadSparkleScore(learningDir));
        answer = avg
          ? `Your 7-day sparkle score average is ${avg.toFixed(1)}/10.`
          : 'No sparkle score logged yet. Try "sparkle score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Shine Score log (web v664).
    const shine_scoreRequest = shine_score.parseShineScoreRequest(latestRequest);
    if (shine_scoreRequest) {
      let answer;
      if (shine_scoreRequest.action === 'log') {
        const days = shine_score.logShineScore(learningDir, shine_scoreRequest.score);
        const avg = shine_score.weekAverage(days);
        answer = `Shine Score logged: ${shine_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = shine_score.weekAverage(shine_score.loadShineScore(learningDir));
        answer = avg
          ? `Your 7-day shine score average is ${avg.toFixed(1)}/10.`
          : 'No shine score logged yet. Try "shine score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Radiance log (web v665).
    const radianceRequest = radiance.parseRadianceRequest(latestRequest);
    if (radianceRequest) {
      let answer;
      if (radianceRequest.action === 'log') {
        const days = radiance.logRadiance(learningDir, radianceRequest.score);
        const avg = radiance.weekAverage(days);
        answer = `Radiance logged: ${radianceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = radiance.weekAverage(radiance.loadRadiance(learningDir));
        answer = avg
          ? `Your 7-day radiance average is ${avg.toFixed(1)}/10.`
          : 'No radiance logged yet. Try "radiance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Luminosity log (web v666).
    const luminosityRequest = luminosity.parseLuminosityRequest(latestRequest);
    if (luminosityRequest) {
      let answer;
      if (luminosityRequest.action === 'log') {
        const days = luminosity.logLuminosity(learningDir, luminosityRequest.score);
        const avg = luminosity.weekAverage(days);
        answer = `Luminosity logged: ${luminosityRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = luminosity.weekAverage(luminosity.loadLuminosity(learningDir));
        answer = avg
          ? `Your 7-day luminosity average is ${avg.toFixed(1)}/10.`
          : 'No luminosity logged yet. Try "luminosity 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Brilliance log (web v667).
    const brillianceRequest = brilliance.parseBrillianceRequest(latestRequest);
    if (brillianceRequest) {
      let answer;
      if (brillianceRequest.action === 'log') {
        const days = brilliance.logBrilliance(learningDir, brillianceRequest.score);
        const avg = brilliance.weekAverage(days);
        answer = `Brilliance logged: ${brillianceRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = brilliance.weekAverage(brilliance.loadBrilliance(learningDir));
        answer = avg
          ? `Your 7-day brilliance average is ${avg.toFixed(1)}/10.`
          : 'No brilliance logged yet. Try "brilliance 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Splendour log (web v668).
    const splendourRequest = splendour.parseSplendourRequest(latestRequest);
    if (splendourRequest) {
      let answer;
      if (splendourRequest.action === 'log') {
        const days = splendour.logSplendour(learningDir, splendourRequest.score);
        const avg = splendour.weekAverage(days);
        answer = `Splendour logged: ${splendourRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = splendour.weekAverage(splendour.loadSplendour(learningDir));
        answer = avg
          ? `Your 7-day splendour average is ${avg.toFixed(1)}/10.`
          : 'No splendour logged yet. Try "splendour 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Grandeur log (web v669).
    const grandeurRequest = grandeur.parseGrandeurRequest(latestRequest);
    if (grandeurRequest) {
      let answer;
      if (grandeurRequest.action === 'log') {
        const days = grandeur.logGrandeur(learningDir, grandeurRequest.score);
        const avg = grandeur.weekAverage(days);
        answer = `Grandeur logged: ${grandeurRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = grandeur.weekAverage(grandeur.loadGrandeur(learningDir));
        answer = avg
          ? `Your 7-day grandeur average is ${avg.toFixed(1)}/10.`
          : 'No grandeur logged yet. Try "grandeur 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Majesty log (web v670).
    const majestyRequest = majesty.parseMajestyRequest(latestRequest);
    if (majestyRequest) {
      let answer;
      if (majestyRequest.action === 'log') {
        const days = majesty.logMajesty(learningDir, majestyRequest.score);
        const avg = majesty.weekAverage(days);
        answer = `Majesty logged: ${majestyRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = majesty.weekAverage(majesty.loadMajesty(learningDir));
        answer = avg
          ? `Your 7-day majesty average is ${avg.toFixed(1)}/10.`
          : 'No majesty logged yet. Try "majesty 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Dazzle log (web v671).
    const dazzleRequest = dazzle.parseDazzleRequest(latestRequest);
    if (dazzleRequest) {
      let answer;
      if (dazzleRequest.action === 'log') {
        const days = dazzle.logDazzle(learningDir, dazzleRequest.score);
        const avg = dazzle.weekAverage(days);
        answer = `Dazzle logged: ${dazzleRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = dazzle.weekAverage(dazzle.loadDazzle(learningDir));
        answer = avg
          ? `Your 7-day dazzle average is ${avg.toFixed(1)}/10.`
          : 'No dazzle logged yet. Try "dazzle 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Glitter Score log (web v672).
    const glitter_scoreRequest = glitter_score.parseGlitterScoreRequest(latestRequest);
    if (glitter_scoreRequest) {
      let answer;
      if (glitter_scoreRequest.action === 'log') {
        const days = glitter_score.logGlitterScore(learningDir, glitter_scoreRequest.score);
        const avg = glitter_score.weekAverage(days);
        answer = `Glitter Score logged: ${glitter_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = glitter_score.weekAverage(glitter_score.loadGlitterScore(learningDir));
        answer = avg
          ? `Your 7-day glitter score average is ${avg.toFixed(1)}/10.`
          : 'No glitter score logged yet. Try "glitter score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Shimmer log (web v673).
    const shimmerRequest = shimmer.parseShimmerRequest(latestRequest);
    if (shimmerRequest) {
      let answer;
      if (shimmerRequest.action === 'log') {
        const days = shimmer.logShimmer(learningDir, shimmerRequest.score);
        const avg = shimmer.weekAverage(days);
        answer = `Shimmer logged: ${shimmerRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = shimmer.weekAverage(shimmer.loadShimmer(learningDir));
        answer = avg
          ? `Your 7-day shimmer average is ${avg.toFixed(1)}/10.`
          : 'No shimmer logged yet. Try "shimmer 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Glimmer log (web v674).
    const glimmerRequest = glimmer.parseGlimmerRequest(latestRequest);
    if (glimmerRequest) {
      let answer;
      if (glimmerRequest.action === 'log') {
        const days = glimmer.logGlimmer(learningDir, glimmerRequest.score);
        const avg = glimmer.weekAverage(days);
        answer = `Glimmer logged: ${glimmerRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = glimmer.weekAverage(glimmer.loadGlimmer(learningDir));
        answer = avg
          ? `Your 7-day glimmer average is ${avg.toFixed(1)}/10.`
          : 'No glimmer logged yet. Try "glimmer 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Flicker Score log (web v675).
    const flicker_scoreRequest = flicker_score.parseFlickerScoreRequest(latestRequest);
    if (flicker_scoreRequest) {
      let answer;
      if (flicker_scoreRequest.action === 'log') {
        const days = flicker_score.logFlickerScore(learningDir, flicker_scoreRequest.score);
        const avg = flicker_score.weekAverage(days);
        answer = `Flicker Score logged: ${flicker_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = flicker_score.weekAverage(flicker_score.loadFlickerScore(learningDir));
        answer = avg
          ? `Your 7-day flicker score average is ${avg.toFixed(1)}/10.`
          : 'No flicker score logged yet. Try "flicker score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Twinkle log (web v676).
    const twinkleRequest = twinkle.parseTwinkleRequest(latestRequest);
    if (twinkleRequest) {
      let answer;
      if (twinkleRequest.action === 'log') {
        const days = twinkle.logTwinkle(learningDir, twinkleRequest.score);
        const avg = twinkle.weekAverage(days);
        answer = `Twinkle logged: ${twinkleRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = twinkle.weekAverage(twinkle.loadTwinkle(learningDir));
        answer = avg
          ? `Your 7-day twinkle average is ${avg.toFixed(1)}/10.`
          : 'No twinkle logged yet. Try "twinkle 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Beam Score log (web v677).
    const beam_scoreRequest = beam_score.parseBeamScoreRequest(latestRequest);
    if (beam_scoreRequest) {
      let answer;
      if (beam_scoreRequest.action === 'log') {
        const days = beam_score.logBeamScore(learningDir, beam_scoreRequest.score);
        const avg = beam_score.weekAverage(days);
        answer = `Beam Score logged: ${beam_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = beam_score.weekAverage(beam_score.loadBeamScore(learningDir));
        answer = avg
          ? `Your 7-day beam score average is ${avg.toFixed(1)}/10.`
          : 'No beam score logged yet. Try "beam score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Ray Score log (web v678).
    const ray_scoreRequest = ray_score.parseRayScoreRequest(latestRequest);
    if (ray_scoreRequest) {
      let answer;
      if (ray_scoreRequest.action === 'log') {
        const days = ray_score.logRayScore(learningDir, ray_scoreRequest.score);
        const avg = ray_score.weekAverage(days);
        answer = `Ray Score logged: ${ray_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = ray_score.weekAverage(ray_score.loadRayScore(learningDir));
        answer = avg
          ? `Your 7-day ray score average is ${avg.toFixed(1)}/10.`
          : 'No ray score logged yet. Try "ray score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Halo Score log (web v679).
    const halo_scoreRequest = halo_score.parseHaloScoreRequest(latestRequest);
    if (halo_scoreRequest) {
      let answer;
      if (halo_scoreRequest.action === 'log') {
        const days = halo_score.logHaloScore(learningDir, halo_scoreRequest.score);
        const avg = halo_score.weekAverage(days);
        answer = `Halo Score logged: ${halo_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = halo_score.weekAverage(halo_score.loadHaloScore(learningDir));
        answer = avg
          ? `Your 7-day halo score average is ${avg.toFixed(1)}/10.`
          : 'No halo score logged yet. Try "halo score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Aura Score log (web v680).
    const aura_scoreRequest = aura_score.parseAuraScoreRequest(latestRequest);
    if (aura_scoreRequest) {
      let answer;
      if (aura_scoreRequest.action === 'log') {
        const days = aura_score.logAuraScore(learningDir, aura_scoreRequest.score);
        const avg = aura_score.weekAverage(days);
        answer = `Aura Score logged: ${aura_scoreRequest.score}/10.` +
          (avg ? ` Your 7-day average is ${avg.toFixed(1)}/10.` : '');
      } else {
        const avg = aura_score.weekAverage(aura_score.loadAuraScore(learningDir));
        answer = avg
          ? `Your 7-day aura score average is ${avg.toFixed(1)}/10.`
          : 'No aura score logged yet. Try "aura score 9/10".';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Clear score logs (web v319): user control over local data.
    const clearScores = scores.parseClearScoresRequest(latestRequest);
    if (clearScores) {
      let answer;
      if (clearScores.action === 'clear-all') {
        let cleared = 0;
        for (const name of scores.SCORE_FILES) {
          if (scores.clearScore(learningDir, name)) cleared += 1;
        }
        answer = cleared
          ? `Cleared ${cleared} score log${cleared === 1 ? '' : 's'} ` +
            'from this computer.'
          : 'No score logs to clear.';
      } else {
        answer = scores.clearScore(learningDir, clearScores.name)
          ? `Cleared your ${clearScores.name.replace(/-/g, ' ')} log ` +
            'from this computer.'
          : `No ${clearScores.name.replace(/-/g, ' ')} log to clear.`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Scores summary (web v308): aggregates every score log.
    if (scores.parseScoresRequest(latestRequest)) {
      const answer = scores.formatSummary(scores.summarise(learningDir), scores.loggingStreak(learningDir));
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Daily briefing (web v61): deterministic assembly of local
    // reminders, to-dos, notes, last automation result, update
    // state. No model call, no network.
    if (briefing.detectBriefingRequest(latestRequest) ||
        briefing.detectBriefingRequest(fuzzy.normalizeCommand(latestRequest) || '')) {
      const items = todo.loadItems(learningDir);
      const disk = selfUpdate.diskWebVersion();
      const answer = briefing.formatBriefing({
        reminders: reminders.openReminders(learningDir),
        todos: items.filter((i) => i.kind === 'todo' && !i.done),
        notes: items.filter((i) => i.kind === 'note'),
        lastAutomationResult: automation.loadSchedule(learningDir).lastResult || null,
        nextAutomationRun: automation.nextRunAt(automation.loadSchedule(learningDir)),
        proposalsWaiting: learning.loadProposals(learningDir).length,
        countdowns: countdowns.loadCountdowns(learningDir).map((c) => ({
          name: c.name, date: countdowns.effectiveDate(c) })),
        waterGlasses: water.loadWater(learningDir)[water.todayKey()] ?? null,
        sleepAverage: sleep.weekAverage(sleep.loadSleep(learningDir)),
        stepsToday: steps.loadSteps(learningDir)[steps.todayKey()] ?? null,
        pagesWeek: reading.weekTotal(reading.loadReading(learningDir)) || null,
        scoresToday: (() => {
          const today = water.todayKey();
          const rows = scores.summarise(learningDir)
            .filter((r) => r.latestDate === today);
          return rows.length
            ? rows.map((r) => `${r.name.toLowerCase()} ${r.latest}/10`)
              .join(', ')
            : null;
        })(),
        plantsDue: plants.duePlants(plants.loadPlants(learningDir))
          .filter((p) => p.due).map((p) => p.name),
        budget: savings.loadBudget(learningDir),
        appointmentsSoon: appointments.loadAppointments(learningDir)
          .map((a) => ({
            name: a.name, time: a.time,
            days: Math.round((Date.parse(`${a.date}T00:00:00Z`) - Date.now()) / 86400000)
          }))
          .filter((a) => a.days >= 0 && a.days <= 7)
          .map((a) => `${a.name} ${a.days === 0 ? 'today' : a.days === 1 ? 'tomorrow' : `in ${a.days} days`}${a.time ? ` ${a.time}` : ''}`),
        billsDue: bills.loadBills(learningDir)
          .filter((b) => !b.paid)
          .map((b) => ({
            name: b.name, amount: b.amount,
            days: Math.round((Date.parse(`${b.due}T00:00:00Z`) - Date.now()) / 86400000)
          }))
          .filter((b) => b.days <= 14)
          .map((b) => `${b.name} $${b.amount.toFixed(2)} ${b.days < 0 ? 'overdue' : `in ${b.days} days`}`),
        gratitude: (() => {
          const entries = todo.loadItems(learningDir)
            .filter((i) => i.kind === 'gratitude');
          return entries.length ? entries[entries.length - 1].text : null;
        })(),
        expiringSoon: warranty.loadWarranties(learningDir)
          .map((w) => ({
            item: w.item,
            days: Math.round((Date.parse(`${w.expires}T00:00:00Z`) -
              Date.now()) / 86400000)
          }))
          .filter((w) => w.days >= 0 && w.days <= 90)
          .map((w) => `${w.item} in ${w.days} days`),
        monthSpend: (() => {
          const prefix = new Date().toISOString().slice(0, 7);
          const month = expenses.loadExpenses(learningDir)
            .filter((e) => e.date.startsWith(prefix));
          return month.length
            ? month.reduce((sum, e) => sum + e.amount, 0) : null;
        })(),
        updateMessage: disk > webVersion
          ? `Update downloaded (v${disk}) — restart needed to finish. Say "update yourself".`
          : `Running v${webVersion}. Say "check for updates" anytime.`
      });
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Focus timer (web v73): Pomodoro cycles on the reminder engine.
    const focusRequest = reminders.parseFocusRequest(latestRequest);
    if (focusRequest) {
      let answer;
      if (focusRequest.action === 'stop') {
        const pending = reminders.openReminders(learningDir)
          .filter((r) => /^(Focus|Break):/.test(r.text));
        for (const r of pending) reminders.deleteReminder(learningDir, r.id);
        answer = pending.length ? 'Focus timer stopped.' : 'No focus timer was running.';
      } else {
        const minutes = Math.min(180, Math.max(1, focusRequest.minutes));
        const label = focusRequest.action === 'focus'
          ? 'Focus: block done — say "break" for a 5-minute break, or "focus" for another block.'
          : 'Break: over — say "focus" for the next block.';
        const added = reminders.addReminder(
          learningDir, label, new Date(Date.now() + minutes * 60000));
        answer = focusRequest.action === 'focus'
          ? `Focus block started: ${minutes} minutes (until ${reminders.formatDue(added)}). Keep this page open; I will announce it here. Say "stop focus" anytime.`
          : `Break started: ${minutes} minutes. I will announce when it is over.`;
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Reminders + timers (web v57): deterministic, offline, no
    // model call — an everyday task the smallest rung never fumbles.
    const reminderRequest = reminders.parseReminderRequest(latestRequest) ||
      reminders.parseReminderRequest(fuzzy.normalizeCommand(latestRequest) || '');
    if (reminderRequest) {
      let answer;
      if (reminderRequest.action === 'list') {
        answer = reminders.formatReminderList(reminders.openReminders(learningDir));
      } else if (reminderRequest.action === 'cancel') {
        const removed = reminders.deleteReminder(learningDir, reminderRequest.index);
        answer = removed ? `Cancelled reminder: ${removed.text}.` : 'That reminder number was not found. Say "list reminders" to see them.';
      } else {
        const added = reminders.addReminder(learningDir, reminderRequest.text, reminderRequest.dueAt, reminderRequest.repeat);
        answer = `Reminder set: ${added.text} — ${reminders.formatDue(added)}${added.repeat ? `, repeating ${added.repeat}` : ''}. ` +
          'Keep this page open and I will announce it here when due; overdue reminders are shown when you return.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // To-do + notes (web v58): deterministic, offline, local.
    let todoRequest = todo.parseTodoRequest(latestRequest) ||
      todo.parseTodoRequest(fuzzy.normalizeCommand(latestRequest) || '');
    // "Bought a house" is conversation unless it is on the list.
    if (todoRequest && todoRequest.action === 'bought' &&
        !todo.loadItems(learningDir).some((i) => i.kind === 'shopping' && !i.done &&
          i.text.toLowerCase().includes(todoRequest.text.toLowerCase()))) {
      todoRequest = null;
    }
    if (todoRequest) {
      let answer;
      if (todoRequest.action === 'list') {
        answer = todo.formatList(todo.loadItems(learningDir));
      } else if (todoRequest.action === 'shopping-list') {
        answer = todo.formatShopping(todo.loadItems(learningDir));
      } else if (todoRequest.action === 'bought') {
        const bought = todo.markBought(learningDir, todoRequest.text);
        answer = bought ? `Ticked off: ${bought.text}.` : `I could not find "${todoRequest.text}" on your shopping list.`;
      } else if (todoRequest.action === 'clear-bought') {
        const cleared = todo.clearBought(learningDir);
        answer = cleared ? `Cleared ${cleared} bought item${cleared === 1 ? '' : 's'}.` : 'Nothing bought to clear.';
      } else if (todoRequest.action === 'add') {
        const added = todo.addItem(learningDir, todoRequest.kind, todoRequest.text, todoRequest.qty, todoRequest.due);
        answer = added.kind === 'note' ? `Note saved: ${added.text}.`
          : added.kind === 'shopping' ? `Added to shopping list: ${added.qty ? `${added.qty} ` : ''}${added.text}.`
          : `Added to your list: ${added.text}${added.due ? ` (due ${added.due})` : ''}.`;
      } else if (todoRequest.action === 'done') {
        const done = todo.setDone(learningDir, todoRequest.index);
        answer = done ? `Done: ${done.text}.` : 'That number was not found. Say "list my todos" to see them.';
      } else if (todoRequest.action === 'delete') {
        const removed = todo.deleteItem(learningDir, todoRequest.index);
        answer = removed ? `Removed: ${removed.text}.` : 'That number was not found. Say "list my todos" to see them.';
      } else {
        const cleared = todo.clearDone(learningDir);
        answer = cleared ? `Cleared ${cleared} completed item${cleared === 1 ? '' : 's'}.` : 'No completed items to clear.';
      }
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      return;
    }
    // Instant answers (web v51): exact arithmetic, percentages,
    // unit conversions and date/time — deterministic, no model
    // call, so even the smallest rung on a modest PC is exact
    // and immediate for these. Whole-message match only.
    const instantResult = instant.instantAnswer(latestRequest);
    if (instantResult) {
      updateJob(job, 'complete', { answer: instantResult.answer });
      await finishLearning(job, 'completed', instantResult.answer);
      return;
    }
    await loadTools();
    // Triage first, locally, with no model call and no network: route,
    // complexity, whether project files / research are needed, and what
    // to do if the internet drops mid-task. Gemini is never triage.
    job.triage = learning.triageTask({
      request: latestRequest,
      capabilities: job.capabilities,
      geminiAvailable: !job.offline && job.capabilities.includes('cloud'),
      offline: job.offline,
      projectRoot: job.projectRoot || null,
      project: job.project || null
    });
    // Retrieve: only the top 3-5 relevant lessons, inside a token budget.
    // The routing decision is logged on the job so the user can see why
    // a task stayed local or was offered to Gemini.
    job.route = decideTaskRoute(job.messages, job.capabilities, {
      geminiAvailable: !job.offline && job.capabilities.includes('cloud'),
      offline: job.offline
    });
    const retrievedLessons = learning.retrieveLessons({
      request: latestRequest,
      scope: job.projectScope || 'global',
      project: job.project || null
    }, { learningDir });
    job.lessonsApplied = retrievedLessons.map((l) => l.id);
    // Offline project retrieval: relevant passages from the project's
    // local index (inside the project folder, no cloud). Runs even when
    // offline — that is the point. Retrieval failure never blocks the task.
    job.retrieval = [];
    job.retrievalSources = [];
    if (job.projectRoot && job.triage.needsFiles) {
      try {
        job.retrieval = retrieval.retrieve(job.projectRoot, latestRequest, { maxChunks: 4, budgetTokens: 800 });
        job.retrievalSources = job.retrieval.map((c) => c.source);
      } catch { job.retrieval = []; job.retrievalSources = []; }
    }
    job.plan = learning.createPlan(latestRequest, job.route.taskType, job.route.route);
    job.budget = multipart.planBudget(latestRequest, { maxRounds: maxToolRounds, maxCalls: maxToolCalls });
    // Order matters for prompt-prefix caching: most stable first.
    // The plan changes only with task type/route, lessons change only
    // when learning does, and retrieved project passages change with
    // every question — so retrieval goes last, where a change breaks
    // the cached prefix as late as possible.
    const planWorthIt = multipart.detectMultipart(latestRequest).isMultipart ||
      (job.triage && job.triage.complexity > 0) ||
      (job.toolCapabilities && job.toolCapabilities.length > 0);
    const typeCorrections = agentThinking.correctionsFor(learningDir, job.agent.type);
    job.lessonText = [
      typeCorrections.length
        ? `User corrections for ${job.agent.type} tasks (apply these): ${typeCorrections.join('; ')}`
        : '',
      multipart.planText(latestRequest),
      planWorthIt ? learning.formatPlanForPrompt(job.plan) : '',
      learning.formatLessonsForPrompt(retrievedLessons),
      retrieval.formatRetrievedForPrompt(job.retrieval)
    ].filter(Boolean).join('\n');

    // Self-update chat command ("update yourself" / "check for
    // updates"): deterministic, no model call, no terminal paste.
    // Apply pulls first and completes the job with a plain answer,
    // then spawns the detached restart helper — the page notices
    // the new version, reloads, and says "Updated to vN".
    const updateCommand = latestRequest.length <= 80
      ? selfUpdate.detectUpdateCommand(latestRequest)
      : null;
    if (updateCommand) {
      let answer;
      let updated = false;
      if (updateCommand.action === 'check') {
        const check = await selfUpdate.checkForUpdate({
          learningDir, runningVersion: webVersion
        });
        answer = check.behind > 0 || check.state === 'restart-needed'
          ? `${check.message} Say "update yourself" and I will finish it and restart myself — no terminal needed.`
          : check.message;
      } else {
        const result = await selfUpdate.applyUpdate({
          learningDir,
          port,
          runningVersion: webVersion,
          restart: false,
          isBusy: () => Boolean(activeJobId && activeJobId !== job.id)
        });
        answer = result.message;
        updated = result.updated === true;
      }
      const readLine = agentThinking.interpretationLine(job.agent);
      if (readLine) answer = `${answer}\n\n${readLine}`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, 'completed', answer);
      if (updated) {
        const timer = setTimeout(() => {
          try {
            selfUpdate.spawnRestart({
              learningDir,
              port,
              expectedVersion: selfUpdate.diskWebVersion(),
              logFile: path.join(learningDir, 'update.log')
            });
          } catch { /* update is downloaded; a manual restart still works */ }
        }, 1500);
        if (typeof timer.unref === 'function') timer.unref();
      }
      return;
    }

    // Automation requests (account checks, LinkedIn digest, bank
    // balance read-only) run as a deterministic harness chain with
    // login pause / vault fill, verified extraction, return to
    // normal, and a one-sentence reply. Money movement is refused
    // outright before anything opens.
    const refused = automation.detectRefusedRequest(latestRequest);
    if (refused) {
      updateJob(job, 'complete', { answer: refused });
      await finishLearning(job, 'incomplete', refused);
      return;
    }
    job.automationRequest = latestRequest.length <= 200
      ? automation.detectAutomationRequest(latestRequest)
      : null;
    if (job.automationRequest) {
      if (!job.capabilities.includes('browser') ||
          !availableToolNames.has('browser__browser_navigate') ||
          !availableToolNames.has('browser__browser_snapshot')) {
        const answer = 'Tick Browser in the integrations row, then ask again — automation opens the site in Chrome, pauses for your login if needed, and replies with one short sentence.';
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'incomplete', answer);
        return;
      }
      const result = await runAutomationChain(job, job.automationRequest);
      job.automationState = result.state;
      const readLine = agentThinking.interpretationLine(job.agent);
      const reply = readLine ? `${result.reply}\n\n${readLine}` : result.reply;
      updateJob(job, 'complete', { answer: reply, loginPrompt: null });
      await finishLearning(job, result.ok ? 'completed' : 'incomplete', reply);
      return;
    }


    // Adult requests route to an adult site, never YouTube — but
    // only on explicit request and only with the companion adult
    // opt-in confirmed. Checked before media detection so "play
    // porn" is never a YouTube search.
    const adultRequest = latestRequest.length <= 160
      ? adultSites.detectAdultRequest(latestRequest) : null;
    if (adultRequest) {
      if (!persona.loadPersona(learningDir).adultConfirmed) {
        const answer = adultSites.adultGateReply();
        updateJob(job, 'complete', { answer });
        return;
      }
      if (!job.capabilities.includes('browser') ||
          !availableToolNames.has('browser__browser_navigate')) {
        const answer = 'Tick Browser in the integrations row, then ask again.';
        updateJob(job, 'complete', { answer });
        return;
      }
      const opened = await openAdultSite(job, adultRequest);
      let answer = opened.declined
        ? 'You declined the browser action, so nothing was opened.'
        : adultSites.adultOpenedReply(adultRequest, opened.verified);
      if (!opened.declined && job.browserFallbackNote) {
        answer = `${answer}\n\n${job.browserFallbackNote}`;
      }
      updateJob(job, 'complete', { answer });
      return;
    }

    // Population multi-part chain: fetch each place once (reuse),
    // deterministic calculator, comparison + table. Falls through
    // to the model with adaptive budget if extraction fails.
    const popTask = multipart.parsePopulationTask(latestRequest);
    if (popTask && job.capabilities.includes('browser') &&
        availableToolNames.has('browser__browser_navigate') &&
        availableToolNames.has('browser__browser_snapshot')) {
      const populations = {};
      for (const place of popTask.places) {
        const nav = await harnessBrowserCall(job, 'browser_navigate', { url: multipart.wikiUrl(place) });
        if (nav.isError) continue;
        await harnessBrowserCall(job, 'browser_wait_for', { time: 2 });
        const snap = await harnessBrowserCall(job, 'browser_snapshot', {});
        if (!snap.isError) {
          const n = multipart.extractPopulation(snap.text);
          if (n) populations[place] = n;
        }
      }
      if (Object.keys(populations).length) {
        const readLine = agentThinking.interpretationLine(job.agent);
        const answer = multipart.formatPopulationAnswer(popTask, populations) +
          (readLine ? `\n\n${readLine}` : '');
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'completed', answer);
        return;
      }
    }

    // Media-play requests run as a deterministic harness chain, not
    // model improvisation: on the smallest rung the model navigated
    // to YouTube, never played the song, and claimed it had. The
    // chain searches, opens the matching video, starts playback,
    // and only claims success from verified page state.
    job.mediaRequest = latestRequest.length <= 160
      ? browserVerify.detectMediaPlayRequest(latestRequest)
      : null;
    // Remember corrections: "not that one, the song" stores a
    // local preference for the last media title and replays it
    // with the corrected intent, so the ambiguity resolves right
    // this time and every next time.
    if (!job.mediaRequest && latestRequest.length <= 160) {
      const correction = browserVerify.parseMediaCorrection(latestRequest);
      const lastMedia = loadMediaPreferences().lastMedia;
      if (correction && lastMedia && lastMedia.query) {
        saveMediaPreference(lastMedia.query, correction.kind);
        job.mediaRequest = {
          site: 'youtube', query: lastMedia.query,
          intent: browserVerify.classifyMediaIntent(
            lastMedia.query, { kind: correction.kind })
        };
        job.mediaCorrectionNote =
          `Got it — remembered: "${lastMedia.query}" means the ` +
          `${correction.kind}. Playing that now.`;
      }
    }
    if (job.mediaRequest && job.capabilities.includes('browser') &&
        availableToolNames.has('browser__browser_navigate') &&
        availableToolNames.has('browser__browser_snapshot') &&
        availableToolNames.has('browser__browser_click')) {
      const chain = await playMediaDeterministic(job, job.mediaRequest);
      let answer;
      if (chain.declined) {
        answer = `You declined the browser action, so "${job.mediaRequest.query}" was not played.`;
      } else if (chain.error) {
        logMediaStep(job, `chain error (${chain.stage || 'unknown'}): ${String(chain.error).slice(0, 300)}`);
        answer = browserVerify.plainMediaFailure(job.mediaRequest.query, chain.stage);
      } else {
        job.browserVerification = chain.verification;
        answer = browserVerify.describeMediaOutcome(job.mediaRequest, chain.verification, chain.stage);
      }
      // Pick detail on EVERY media reply path — playing, paused,
      // unconfirmed, not-found, error, declined (live v33: the
      // unconfirmed reply carried none, hiding why).
      if (job.mediaCorrectionNote) {
        answer = `${job.mediaCorrectionNote}\n\n${answer}`;
      }
      if (job.mediaPickDetail) answer = `${answer}\n\n${job.mediaPickDetail}`;
      if (job.browserFallbackNote) answer = `${answer}\n\n${job.browserFallbackNote}`;
      updateJob(job, 'complete', { answer });
      await finishLearning(job, chain.verification && chain.verification.verified ? 'completed' : 'incomplete', answer);
      return;
    }

    while (true) {
      updateJob(job, 'processing', {
        stage: 'thinking',
        stageStartedAt: Date.now(),
        toolName: null,
        partialText: ''
      });
      const assistant = await requestCompletion(job.messages, tools, job.lessonText || '',
        (partial) => { job.partialText = partial; },
        job.abortController ? job.abortController.signal : null,
        job.toolCapabilities || []);
      const toolCalls = Array.isArray(assistant.tool_calls) ? assistant.tool_calls : [];

      if (!toolCalls.length) {
        if (typeof assistant.content !== 'string' || !assistant.content.trim()) {
          throw new Error('The local model returned no text. Try rephrasing the request.');
        }
        // The model narrated progress ("I have taken a snapshot... Now,
        // I will look for...") instead of doing the next step: that is
        // not a finished answer. Nudge it to continue, naming the next
        // tool and the data already in hand, bounded so a model that
        // keeps narrating still finishes instead of looping forever.
        // Structural check: if the most recent tool result was an
        // error, a short reply that announces a next action is
        // progress, not a result — even when it leads with the error
        // report (round 5: the browser tool rejected the selector and
        // the model announced "I will use a different approach...").
        const afterToolError = learning.lastToolResultWasError(job.messages);
        if (learning.shouldNudgeProgressReply({ content: assistant.content, toolRounds, progressNudges, afterToolError })) {
          progressNudges++;
          job.messages.push({ role: 'assistant', content: assistant.content });
          job.messages.push({
            role: 'user',
            content: learning.buildContinueNudge({ toolsUsed: job.toolsUsed, availableTools: [...availableToolNames] })
          });
          continue;
        }
        if (learning.isProgressOnlyReply(assistant.content, { afterToolError })) {
          // The nudge gate is closed — the cap was reached, or this
          // follow-up job has had no tool rounds yet — so a
          // progress-only reply is not a finished answer. Finish
          // honestly incomplete instead of delivering the narration
          // as 'completed': a stall must not be learned from as a
          // success.
          await finishIncomplete(job, assistant.content, { progressNudges, toolRounds });
          return;
        }
        const gated = await gateBrowserClaim(job, assistant.content, availableToolNames);
        if (gated.verification) job.browserVerification = gated.verification;
        updateJob(job, 'complete', { answer: gated.answer });
        await finishLearning(job, 'completed', gated.answer);
        return;
      }

      toolRounds++;
      const budget = job.budget || { maxRounds: maxToolRounds, maxCalls: maxToolCalls };
      if (toolRounds > budget.maxRounds) {
        // Budget spent: finish from evidence gathered, never give up.
        job.messages.push({ role: 'user', content: 'Tool budget reached. Give the final answer now from evidence already gathered, completing every part you can and stating plainly any part not confirmed. Include the requested table/format.' });
        const final = await requestCompletion(job.messages, [], job.lessonText || '', null, null, job.toolCapabilities || []);
        const answer = (final.content || '').trim() || 'I gathered evidence but could not finish every part — ask me to continue and I will pick up from here.';
        updateJob(job, 'complete', { answer });
        await finishLearning(job, 'incomplete', answer);
        return;
      }

      const assistantMessage = {
        role: 'assistant',
        content: assistant.content || null,
        tool_calls: toolCalls
      };
      job.messages.push(assistantMessage);

      for (const call of toolCalls) {
        toolCallCount++;
        if (toolCallCount > (job.budget ? job.budget.maxCalls : maxToolCalls)) {
          job.messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify({ error: 'Tool budget reached — answer from evidence already gathered.' }) });
          continue;
        }
        const callId = call.id;
        const publicName = call.function?.name;
        if (typeof callId !== 'string' || !callId ||
            typeof publicName !== 'string') {
          throw new Error('The model returned an invalid tool call.');
        }

        let args;
        try {
          args = normalizeToolArguments(call);
        } catch (error) {
          job.messages.push({
            role: 'tool',
            tool_call_id: callId,
            content: JSON.stringify({ error: error.message })
          });
          continue;
        }

        if (!availableToolNames.has(publicName)) {
          job.messages.push({
            role: 'tool',
            tool_call_id: callId,
            content: JSON.stringify({ error: 'That tool is not enabled for this request.' })
          });
          continue;
        }

        if (mcpRegistry.requiresApproval(publicName, args)) {
          const provider = publicName.split('__', 1)[0];
          const approved = await ensureApproved(job, publicName,
            provider === 'search'
              ? 'This sends the query to DuckDuckGo.'
              : provider === 'outlook'
                ? publicName === 'outlook__create_outlook_draft'
                  ? 'This saves an email draft. Review the exact recipients, subject, and body; it will not be sent.'
                  : 'This reads private Inbox data. The email connector cannot send or delete email.'
                : provider === 'files'
                  ? 'This will create or replace a file inside an approved sync folder. Review the exact path and content before allowing it.'
                    : provider === 'office'
                      ? 'This will create or edit a Word or Excel document inside an approved sync folder. Review the exact path and content before allowing it.'
                      : provider === 'cloud'
                        ? 'This sends the exact text to Google Gemini (gemini-3.6-flash) after the Windows dialog. Private traces are never sent; cancel in either window to stay local.'
                    : 'This controls the browser. Review the destination or action before allowing it.',
            args);
          if (!approved) {
            job.messages.push({
              role: 'tool',
              tool_call_id: callId,
              content: JSON.stringify({ error: 'The user did not approve this action. Do not retry it.' })
            });
            continue;
          }
        }

        updateJob(job, 'processing', {
          stage: 'running_tool',
          stageStartedAt: Date.now(),
          toolName: publicName
        });
        let result;
        const cacheKey = publicName + ':' + JSON.stringify(args);
        job.toolCache = job.toolCache || new Map();
        if (job.toolCache.has(cacheKey)) {
          result = job.toolCache.get(cacheKey);
        } else {
          try {
            job.toolsUsed = [...new Set([...(job.toolsUsed || []), publicName])];
            result = await mcpRegistry.callTool(publicName, args);
          } catch (error) {
            result = { text: error.message, isError: true };
          }
          if (!result.isError) job.toolCache.set(cacheKey, result);
        }
        recordBrowserState(job, publicName, result);
        job.messages.push({
          role: 'tool',
          tool_call_id: callId,
          content: JSON.stringify(result)
        });
      }
    }
  } catch (error) {
    if (job.cancelled || error.cancelled) {
      // Stopped by the user: a clean end, not an error, and the
      // partial text (if any) stays visible.
      updateJob(job, 'cancelled', {
        answer: job.partialText
          ? `${job.partialText}\n\n(Stopped by you.)`
          : 'Stopped by you.'
      });
      try { await finishLearning(job, 'incomplete', job.answer); } catch { /* best-effort */ }
      return;
    }
    updateJob(job, 'error', { error: error.message || 'The local assistant task failed.' });
    // A failure is itself a learning signal: capture it so the next
    // similar task can be narrower, or escalated to Gemini, instead of
    // repeating the same steps. Reflection is best-effort here.
    try { await finishLearning(job, /timed out|too long/i.test(error.message || '') ? 'timeout' : 'error', '', error.message); } catch { /* learning must never mask the task error */ }
  } finally {
    if (activeJobId === job.id) {
      activeJobId = null;
      mcpRegistry.scheduleClose();
    }
  }
}

async function runDirectOutlookLaunch(job) {
  try {
    const toolName = 'outlook__open_outlook_app';
    updateJob(job, 'processing', {
      stage: 'running_tool',
      stageStartedAt: Date.now(),
      toolName
    });
    const tools = await mcpRegistry.getTools(['outlook']);
    if (!tools.some((tool) => tool.function.name === toolName)) {
      throw new Error('The Outlook app launcher is not available.');
    }
    const result = await mcpRegistry.callTool(toolName, {});
    if (result.isError) throw new Error(result.text);
    const launch = JSON.parse(result.text);
    if (launch.opened !== true) throw new Error('Windows did not confirm that Outlook opened.');
    const answer = launch.activated
      ? `${launch.alreadyRunning ? 'Brought' : 'Opened'} ${launch.edition || 'Outlook'} to the foreground.`
      : `${launch.edition || 'Outlook'} is open, but Windows did not confirm that its window came to the foreground.`;
    updateJob(job, 'complete', { answer });
  } catch (error) {
    updateJob(job, 'error', { error: error.message || 'Could not open Outlook.' });
  } finally {
    if (activeJobId === job.id) {
      activeJobId = null;
      mcpRegistry.scheduleClose();
    }
  }
}

function completeDirectResponse(job, answer) {
  updateJob(job, 'complete', { answer });
  if (activeJobId === job.id) {
    activeJobId = null;
    mcpRegistry.scheduleClose();
  }
}

function cleanJobs() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [id, job] of jobs) {
    if (job.updatedAt < cutoff && job.state !== 'processing' && job.state !== 'approval_required') {
      jobs.delete(id);
    }
  }
}

async function handleChat(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (activeJobId) {
    sendJson(response, 409, { error: 'Another local model request is still running. Wait for it to finish.' });
    return;
  }

  const body = await readJson(request);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw Object.assign(new Error('Request body must be a JSON object.'), { status: 400 });
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 40) {
    sendJson(response, 400, { error: 'Send between 1 and 40 chat messages.' });
    return;
  }
  const messages = body.messages.map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role) ||
        typeof message.content !== 'string' || message.content.length > 100000) {
      throw Object.assign(new Error('Each message must have a supported role and text content.'), { status: 400 });
    }
    return { role: message.role, content: message.content };
  });
  const requestedCapabilities = body.capabilities === undefined ? ['browser'] : body.capabilities;
  if (!Array.isArray(requestedCapabilities) ||
      requestedCapabilities.some((provider) => !allowedCapabilities.has(provider))) {
    throw Object.assign(new Error('One or more selected integrations are not available.'), { status: 400 });
  }
  // Offline mode: the user (or DSAI_OFFLINE) says no internet. Search and
  // Gemini need the internet, so they are dropped — the task still runs
  // locally with files, lessons, and the project index. This is a mode,
  // not an error.
  const offlineRequested = body.offline === true ||
    process.env.DSAI_OFFLINE === '1' || process.env.DSAI_OFFLINE === 'true';
  const capabilities = offlineRequested
    ? [...new Set(requestedCapabilities)].filter((c) => c !== 'cloud' && c !== 'search')
    : [...new Set(requestedCapabilities)];
  // Optional project folder for offline retrieval. It must be inside an
  // approved root; anything else is rejected before any file is read.
  let projectRoot = null;
  let project = null;
  if (body.projectRoot !== undefined && body.projectRoot !== null && body.projectRoot !== '') {
    try {
      projectRoot = retrieval.validateProjectRoot(body.projectRoot, loadAllowedRoots());
      project = path.basename(projectRoot);
    } catch (error) {
      sendJson(response, 400, { error: error.message });
      return;
    }
  }

  cleanJobs();
  const job = {
    id: crypto.randomUUID(),
    messages,
    capabilities,
    offline: offlineRequested,
    projectRoot,
    project,
    state: 'processing',
    stage: 'preparing_tools',
    stageStartedAt: Date.now(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    abortController: new AbortController(),
    cancelled: false
  };
  jobs.set(job.id, job);
  activeJobId = job.id;
  if (isExplicitOutlookAppLaunch(messages, job.capabilities)) {
    runDirectOutlookLaunch(job);
  } else {
    const limitation = getOutlookSendLimitation(messages, job.capabilities);
    if (limitation) {
      completeDirectResponse(job, limitation);
    } else {
      runAgent(job);
    }
  }
  sendJson(response, 202, { jobId: job.id });
}

// Stop button (web v40): cancel the running job. Aborts the model
// request and releases any pending approval as a decline, so the
// job ends cleanly instead of the user waiting minutes on CPU.
async function handleCancel(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) { sendJson(response, 404, { error: 'This task has expired. Start a new request.' }); return; }
  if (['complete', 'error', 'cancelled', 'incomplete'].includes(job.state)) {
    sendJson(response, 200, { state: job.state, alreadyFinished: true });
    return;
  }
  job.cancelled = true;
  if (job.abortController) job.abortController.abort();
  if (job.resolveApproval) {
    const resolve = job.resolveApproval;
    job.resolveApproval = null;
    if (job.approvalTimer) clearTimeout(job.approvalTimer);
    resolve({ approved: false, always: false });
  }
  sendJson(response, 200, { state: 'cancelling' });
}

async function handleApproval(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) {
    sendJson(response, 404, { error: 'This task has expired. Start a new request.' });
    return;
  }
  if (job.state !== 'approval_required' || typeof job.resolveApproval !== 'function') {
    sendJson(response, 409, { error: 'This task is not waiting for approval.' });
    return;
  }

  const body = await readJson(request);
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      typeof body.approved !== 'boolean' ||
      (body.always !== undefined && typeof body.always !== 'boolean')) {
    sendJson(response, 400, { error: 'Choose Allow once, Always allow, or Decline.' });
    return;
  }
  if (job.state !== 'approval_required' || typeof job.resolveApproval !== 'function') {
    sendJson(response, 409, { error: 'The approval request has expired.' });
    return;
  }
  clearTimeout(job.approvalTimer);
  const resolve = job.resolveApproval;
  job.resolveApproval = null;
  updateJob(job, 'processing', { approval: null });
  // Always allow only counts alongside an approval; a decline never
  // remembers anything.
  resolve({ approved: body.approved, always: body.approved && body.always === true });
  sendJson(response, 202, { accepted: true });
}

function getPublicJob(job) {
  return {
    state: job.state,
    ...(job.state === 'processing' ? {
      stage: job.stage,
      stageElapsedMs: Date.now() - (job.stageStartedAt || job.createdAt),
      toolName: job.toolName || undefined,
      // Tokens streamed so far this round, so the chat can show the
      // answer being written instead of a bare spinner.
      ...(job.partialText ? { partialText: job.partialText } : {})
    } : {}),
    ...(job.state === 'approval_required' ? { approval: job.approval } : {}),
    ...(job.state === 'login_required' ? { loginPrompt: job.loginPrompt } : {}),
    ...(job.state === 'complete' || job.state === 'cancelled' ? { answer: job.answer } : {}),
    ...(job.browserVerification ? { browserVerification: job.browserVerification } : {}),
    ...(job.mediaScreenshot ? { mediaScreenshot: job.mediaScreenshot } : {}),
    ...(job.browserMode ? { browserMode: job.browserMode } : {}),
    ...(job.state === 'incomplete' ? {
      answer: job.answer,
      incomplete: true,
      unfinishedSteps: job.unfinishedSteps || [],
      progressNudges: job.progressNudges ?? 0,
      toolRounds: job.toolRounds ?? 0
    } : {}),
    ...(job.state === 'error' ? { error: job.error } : {}),
    ...(job.route ? { route: job.route.route, routeReason: job.route.reason } : {}),
    ...(job.triage ? {
      triage: { route: job.triage.route, complexity: job.triage.complexity, needsFiles: job.triage.needsFiles, offline: job.triage.offline, fallback: job.triage.fallback }
    } : {}),
    ...(job.offline ? { offline: true } : {}),
    ...(job.retrievalSources && job.retrievalSources.length ? { retrievalSources: [...new Set(job.retrievalSources)] } : {}),
    ...(job.traceId ? { traceId: job.traceId } : {}),
    ...(typeof job.learnedFromThisTask === 'boolean' ? {
      learnedFromThisTask: job.learnedFromThisTask,
      reflectionStatus: job.reflectionStatus || null,
      proposalCount: job.proposalCount || 0
    } : {})
  };
}

function learningSummary() {
  const state = learning.readState(learningDir);
  return {
    paused: state.learningPaused === true,
    lessons: learning.loadLessons(learningDir),
    proposals: learning.loadProposals(learningDir),
    recentTraces: learning.loadTraces(learningDir, 10).map((t) => ({
      id: t.id, createdAt: t.createdAt, surface: t.surface, taskType: t.taskType,
      request: String(t.request || '').slice(0, 200), outcome: t.outcome,
      feedback: t.feedback, privacyBlocked: t.privacyBlocked
    })),
    state
  };
}


/* Companion persona (BACKLOG item 31): user-shaped relationship
   style, off by default, stored only in the local learning dir.
   Saving normalizes (romantic/adult clamp to tasteful without the
   adult confirmation); reset deletes persona.json. */
async function handlePersona(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/persona') {
    sendJson(response, 200, { persona: persona.loadPersona(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona') {
    const body = await readJson(request);
    sendJson(response, 200, { persona: persona.savePersona(learningDir, body || {}) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona/reset') {
    // Easy reset means everything: persona and relationship memory.
    persona.clearMemory(learningDir);
    sendJson(response, 200, { persona: persona.resetPersona(learningDir), memory: [] });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/persona/memory') {
    sendJson(response, 200, { memory: persona.loadMemory(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona/memory') {
    const body = await readJson(request);
    const result = persona.addMemoryNote(learningDir, body && body.text);
    if (!result.added) {
      sendJson(response, 400, { error: 'Give a short note to remember.' });
      return;
    }
    sendJson(response, 200, { memory: result.notes });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/persona/memory/delete') {
    const body = await readJson(request);
    const result = persona.removeMemoryNote(learningDir, body && body.id);
    sendJson(response, 200, { memory: result.notes, removed: result.removed.length });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* Remembered approval permissions ("Always allow"): stored only in
   permissions.json in the local learning dir, revocable here. */
async function handlePermissions(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/permissions') {
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/permissions/revoke') {
    const body = await readJson(request);
    if (!body || !permissions.isKnownCategory(body.category)) {
      sendJson(response, 400, { error: 'Provide a known permission category to revoke.' });
      return;
    }
    permissions.revokeCategory(learningDir, body.category);
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/permissions/revoke-site') {
    const body = await readJson(request);
    if (!body || !permissions.isValidOrigin(body.origin)) {
      sendJson(response, 400, { error: 'Provide a site origin to revoke.' });
      return;
    }
    permissions.revokeSiteCredential(learningDir, body.origin);
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/permissions/reset') {
    permissions.resetPermissions(learningDir);
    sendJson(response, 200, { permissions: permissions.describePermissions(learningDir) });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}


/* Inbuilt safe vault: encrypted credentials in the learning dir.
   Passphrases and passwords arrive only from the local chat UI,
   are never logged, and list responses are masked. Reveal needs
   the master passphrase re-entered. */
async function handleVault(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  try {
    if (request.method === 'GET' && request.url === '/api/vault') {
      sendJson(response, 200, {
        vault: vault.status(),
        entries: vault.unlocked ? vault.list() : []
      });
      return;
    }
    const body = request.method === 'POST' ? await readJson(request) : null;
    if (request.method === 'POST' && request.url === '/api/vault/create') {
      sendJson(response, 200, { vault: vault.create(body && body.passphrase) });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/unlock') {
      const status = vault.unlock(body && body.passphrase);
      sendJson(response, 200, { vault: status, entries: vault.list() });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/lock') {
      sendJson(response, 200, { vault: vault.lock(), entries: [] });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/entries') {
      const entry = vault.add(body || {});
      sendJson(response, 200, { entry, entries: vault.list() });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/entries/delete') {
      vault.remove(body && body.id);
      sendJson(response, 200, { entries: vault.list() });
      return;
    }
    if (request.method === 'POST' && request.url === '/api/vault/reveal') {
      sendJson(response, 200, vault.reveal(body && body.id, body && body.passphrase));
      return;
    }
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* Automation schedule: off by default, non-financial recipes
   only. A due run still needs account-read Always allow and a
   logged-in session; otherwise it is skipped and recorded. */
async function handleAutomationSchedule(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/automation/schedule') {
    const schedule = automation.loadSchedule(learningDir);
    sendJson(response, 200, { schedule: { ...schedule, nextRunAt: automation.nextRunAt(schedule) } });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/automation/schedule') {
    const body = await readJson(request);
    const current = automation.loadSchedule(learningDir);
    const schedule = automation.saveSchedule(learningDir, { ...current, ...(body || {}) });
    sendJson(response, 200, { schedule: { ...schedule, nextRunAt: automation.nextRunAt(schedule) } });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* Self-update: DSAI checks GitHub, shows a plain banner, and on
   "Update now" (or the auto-update toggle, when idle) pulls and
   restarts herself — the user never pastes terminal commands.
   Localhost-only like every other endpoint; never mid-job. */
let updateApplying = false;
async function handleUpdate(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/update/check') {
    const check = await selfUpdate.checkForUpdate({
      learningDir, runningVersion: webVersion
    });
    sendJson(response, 200, { check, settings: selfUpdate.loadSettings(learningDir) });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/update/settings') {
    sendJson(response, 200, { settings: selfUpdate.loadSettings(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/update/settings') {
    const body = await readJson(request);
    sendJson(response, 200, { settings: selfUpdate.saveSettings(learningDir, body || {}) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/update/apply') {
    if (activeJobId || updateApplying) {
      sendJson(response, 409, {
        error: 'A task is still running, so DSAI did not update. Try again when it finishes.'
      });
      return;
    }
    updateApplying = true;
    try {
      const result = await selfUpdate.applyUpdate({
        learningDir,
        port,
        runningVersion: webVersion,
        isBusy: () => Boolean(activeJobId)
      });
      sendJson(response, 200, { result });
    } finally {
      updateApplying = false;
    }
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

async function handleLoginDone(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) {
    sendJson(response, 404, { error: 'This task has expired. Start a new request.' });
    return;
  }
  job.loginDone = true;
  sendJson(response, 202, { accepted: true });
}

/* "Train together" browser settings: visible Chrome by default,
   server auto-launches the DSAI profile window when needed. */
async function handleBrowserSettings(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/browser-settings') {
    const settings = browserSettings.loadSettings(learningDir);
    const probe = settings.useMyChrome
      ? await browserSettings.probeCdp(settings) : { reachable: false };
    sendJson(response, 200, {
      settings, chromeReachable: probe.reachable,
      probeReason: probe.reason || null,
      probeDetail: settings.useMyChrome
        ? browserSettings.describeProbe(probe, settings) : null,
      instructions: settings.useMyChrome && !probe.reachable
        ? browserSettings.attachInstructions(settings, probe) : null,
      paste: browserSettings.chromeRelaunchPaste(settings)
    });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/browser-settings') {
    const body = await readJson(request);
    const settings = browserSettings.saveSettings(learningDir, body || {});
    if (!settings.useMyChrome) mcpRegistry.setBrowserCdpEndpoint(null);
    // One-button flow: "Open my Chrome window" turns the toggle on
    // and launches the window server-side — never PowerShell.
    const probe = !settings.useMyChrome
      ? { reachable: false }
      : body && body.launch
        ? (await browserSettings.ensureChromeReachable(settings)).probe
        : await browserSettings.probeCdp(settings);
    sendJson(response, 200, {
      settings, chromeReachable: probe.reachable,
      probeReason: probe.reason || null,
      probeDetail: settings.useMyChrome
        ? browserSettings.describeProbe(probe, settings) : null,
      instructions: settings.useMyChrome && !probe.reachable
        ? browserSettings.attachInstructions(settings, probe) : null,
      paste: browserSettings.chromeRelaunchPaste(settings)
    });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

function handleScreenshot(request, response, file) {
  if (!isAllowedOrigin(request) || !/^media-[\w-]+\.png$/.test(file)) {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }
  const full = path.join(learningDir, 'screenshots', file);
  fs.readFile(full, (error, data) => {
    if (error) { sendJson(response, 404, { error: 'Not found.' }); return; }
    response.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    response.end(data);
  });
}

async function handleLearning(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/learning/export') {
    const lessons = learning.loadLessons(learningDir);
    const proposals = learning.loadProposals(learningDir);
    const lines = ['# DSAI lessons', '', `Active: ${lessons.length} · Proposed: ${proposals.length}`, ''];
    lines.push('## Active lessons', '');
    for (const lesson of lessons) {
      lines.push(`- [${lesson.type || 'lesson'}] ${lesson.text}` +
        (typeof lesson.confidence === 'number' ? ` (confidence ${lesson.confidence})` : ''));
    }
    lines.push('', '## Proposed lessons (waiting for review)', '');
    for (const proposal of proposals) {
      lines.push(`- [${proposal.type || 'lesson'}] ${proposal.text}`);
    }
    response.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="dsai-lessons.md"'
    });
    response.end(lines.join('\n'));
    return;
  }
  if (request.method === 'GET' && request.url === '/api/learning') {
    sendJson(response, 200, learningSummary());
    return;
  }
  if (request.method === 'POST' && request.url === '/api/learning/pause') {
    const body = await readJson(request);
    const state = learning.setLearningPaused(learningDir, body && body.paused === true);
    sendJson(response, 200, { paused: state.learningPaused === true });
    return;
  }
  const reviewMatch = request.method === 'POST' &&
    request.url.match(/^\/api\/learning\/lessons\/([A-Za-z0-9-]+)\/review$/);
  if (reviewMatch) {
    const body = await readJson(request);
    if (!body || !['approved', 'rejected'].includes(body.decision)) {
      sendJson(response, 400, { error: 'Decision must be approved or rejected.' });
      return;
    }
    const result = learning.reviewProposal(learningDir, reviewMatch[1], body.decision, body.editedText);
    if (!result) { sendJson(response, 404, { error: 'That lesson proposal was not found.' }); return; }
    sendJson(response, 200, { lesson: result });
    return;
  }
  const deleteMatch = request.method === 'DELETE' &&
    request.url.match(/^\/api\/learning\/lessons\/([A-Za-z0-9-]+)$/);
  if (deleteMatch) {
    learning.deleteLesson(learningDir, deleteMatch[1]);
    sendJson(response, 200, { deleted: true });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

/* ------------------------------------------------------------------ */
/* Scheduled self-review — manual run, schedule control, and proposal  */
/* review. Scheduled (timer) runs are local only. A Gemini second pass */
/* happens only on a manual run when the user ticks Gemini AND the     */
/* cloud capability is enabled — it goes through the same approval     */
/* dialog as every other cloud call, and never for private traces.     */
/* Nothing in a review is applied until the user approves it here.     */
/* ------------------------------------------------------------------ */

function reviewSummary(review) {
  if (!review) return null;
  return {
    id: review.id,
    createdAt: review.createdAt,
    source: review.source,
    status: review.status,
    traceCount: review.scope ? review.scope.traceCount : 0,
    stats: review.stats || null,
    pendingProposals: review.proposals.filter((p) => p.status === 'pending').length,
    totalProposals: review.proposals.length,
    appliedNotes: review.appliedNotes || []
  };
}

async function runWebReview({ withGemini = false, source = 'manual' } = {}) {
  const result = learning.runSelfReview(learningDir, { source });
  if (!result.review) return result;
  const review = result.review;
  if (!withGemini) return { review };
  // Gemini second pass: aggregated summary only, no trace content.
  const prompt = learning.buildReviewPrompt(review);
  if (!prompt) return { review, geminiStatus: 'blocked-private' };
  try {
    await mcpRegistry.getTools(['cloud']);
    const response = await mcpRegistry.callTool('cloud__reflect_on_task', { prompt, traceId: review.id });
    if (response.isError) return { review, geminiStatus: 'offline-local-fallback' };
    const extra = learning.parseReviewReply(response.text);
    if (extra.length) learning.addReviewProposals(learningDir, review.id, extra);
    return { review: learning.getReview(learningDir, review.id) || review, geminiStatus: extra.length ? 'proposed' : 'no-extra-proposals' };
  } catch {
    return { review, geminiStatus: 'offline-local-fallback' };
  }
}

async function handleReview(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/review') {
    const reviews = learning.loadReviews(learningDir);
    const latest = reviews[reviews.length - 1] || null;
    sendJson(response, 200, {
      schedule: learning.getReviewSchedule(learningDir),
      due: learning.reviewDue(learningDir),
      latest: reviewSummary(latest),
      reviews: reviews.map(reviewSummary).reverse()
    });
    return;
  }
  const oneMatch = request.method === 'GET' &&
    request.url.match(/^\/api\/review\/([A-Za-z0-9-]+)$/);
  if (oneMatch) {
    const review = learning.getReview(learningDir, oneMatch[1]);
    if (!review) { sendJson(response, 404, { error: 'That review was not found.' }); return; }
    sendJson(response, 200, { review });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/review/run') {
    const body = await readJson(request).catch(() => ({}));
    // withGemini is set only by the UI checkbox; the cloud tool itself
    // still shows its Windows approval dialog before anything is sent.
    const withGemini = body && body.withGemini === true;
    const result = await runWebReview({ withGemini, source: withGemini ? 'manual-gemini' : 'manual' });
    if (!result.review) {
      sendJson(response, 200, { review: null, reason: result.reason, traceCount: result.traceCount, minTraces: result.minTraces });
      return;
    }
    sendJson(response, 200, { review: result.review, geminiStatus: result.geminiStatus || 'local-only' });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/review/schedule') {
    const body = await readJson(request);
    if (!body || typeof body !== 'object') {
      sendJson(response, 400, { error: 'Provide enabled and intervalHours.' });
      return;
    }
    try {
      const schedule = learning.setReviewSchedule(learningDir, body);
      sendJson(response, 200, { schedule });
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }
  const proposalMatch = request.method === 'POST' &&
    request.url.match(/^\/api\/review\/([A-Za-z0-9-]+)\/proposals\/([A-Za-z0-9-]+)\/review$/);
  if (proposalMatch) {
    const body = await readJson(request);
    if (!body || !['approved', 'rejected'].includes(body.decision)) {
      sendJson(response, 400, { error: 'Decision must be approved or rejected.' });
      return;
    }
    const result = learning.applyReviewProposal(learningDir, proposalMatch[1], proposalMatch[2], body.decision);
    if (!result) { sendJson(response, 404, { error: 'That review proposal was not found, or was already decided.' }); return; }
    sendJson(response, 200, { review: result.review, proposal: result.proposal });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Verification / self-critique, on demand (button in the UI, not automatic,
// so a task never triggers a surprise second Gemini approval dialog).
// Private answers get the local checklist instead of a cloud call.
async function handleVerify(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) { sendJson(response, 404, { error: 'This task has expired. Start a new request.' }); return; }
  const latestUser = [...job.messages].reverse().find((m) => m.role === 'user');
  const trace = {
    request: latestUser ? latestUser.content : '',
    answer: job.answer || '',
    taskType: job.route ? job.route.taskType : undefined,
    capabilities: job.capabilities
  };
  const prompt = learning.buildVerificationPrompt(trace);
  if (!prompt) {
    sendJson(response, 200, {
      verifiedBy: 'local-checklist',
      passed: null,
      issues: [],
      fix: 'Private task: check the result against the plan yourself — do the numbers/code match what a tool confirmed, and is anything claimed that no tool confirmed?'
    });
    return;
  }
  if (!job.capabilities.includes('cloud')) {
    sendJson(response, 200, {
      verifiedBy: 'local-checklist',
      passed: null,
      issues: [],
      fix: 'Enable Gemini in the tools list to get a Gemini verification, or check the result against the plan yourself.'
    });
    return;
  }
  try {
    await mcpRegistry.getTools(['cloud']);
    const result = await mcpRegistry.callTool('cloud__ask_gemini_cloud', { prompt });
    if (result.isError) { sendJson(response, 200, { verifiedBy: 'gemini', passed: null, issues: [], fix: result.text }); return; }
    const parsed = learning.parseVerificationReply(result.text);
    sendJson(response, 200, { verifiedBy: 'gemini', ...(parsed || { passed: null, issues: [], fix: result.text.slice(0, 500) }) });
  } catch (error) {
    sendJson(response, 200, { verifiedBy: 'gemini', passed: null, issues: [], fix: error.message });
  }
}

async function handleFeedback(request, response, jobId) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  const job = jobs.get(jobId);
  if (!job) { sendJson(response, 404, { error: 'This task has expired. Start a new request.' }); return; }
  const body = await readJson(request);
  if (!body || typeof body !== 'object' || !learning.FEEDBACK_VALUES.has(body.feedback)) {
    sendJson(response, 400, { error: 'Feedback must be accepted, corrected, reasked, up, down, or regenerated.' });
    return;
  }
  job.feedback = body.feedback;
  job.correction = typeof body.correction === 'string' ? body.correction.slice(0, 4000) : null;
  // A correction must create/update a lesson, not just be forgotten.
  // Re-capture the task with the correction attached; the local fallback
  // proposes a lesson from it, and Gemini reflection is offered only if
  // the cloud capability was enabled and the trace passes the privacy gate.
  const latestUser = [...job.messages].reverse().find((m) => m.role === 'user');
  const trace = learning.captureTrace({
    surface: 'web',
    request: latestUser ? latestUser.content : '',
    toolsUsed: job.toolsUsed || [],
    answer: job.answer || '',
    outcome: body.feedback === 'corrected' ? 'corrected' : 'completed',
    feedback: body.feedback,
    correction: job.correction,
    lessonsApplied: job.lessonsApplied || []
  }, { learningDir });
  job.traceId = trace.id;
  const reflection = await reflectOnTrace(trace, job);
  job.reflectionStatus = reflection.status;
  job.learnedFromThisTask = reflection.proposals.length > 0;
  job.proposalCount = reflection.proposals.length;
  sendJson(response, 200, {
    learnedFromThisTask: job.learnedFromThisTask,
    reflectionStatus: job.reflectionStatus,
    proposalCount: job.proposalCount
  });
}

// Saved conversation: restore on page load, clear on New chat.
// Local only — the file lives in the learning dir, never the repo.
async function handleConversation(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/conversation') {
    sendJson(response, 200, conversation.loadConversation(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversation/clear') {
    sendJson(response, 200, conversation.clearConversation(learningDir));
    return;
  }
  if (request.method === 'GET' && request.url === '/api/conversations/export') {
    response.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="dsai-chats.md"'
    });
    response.end(conversation.exportAllMarkdown(learningDir));
    return;
  }
  if (request.method === 'GET' && request.url.startsWith('/api/conversations')) {
    const query = new URL(request.url, 'http://127.0.0.1').searchParams.get('q') || '';
    sendJson(response, 200, conversation.listConversations(learningDir, query));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/import') {
    const body = await readJson(request, 4 * 1024 * 1024);
    const imported = conversation.importMarkdown(learningDir, body && body.markdown);
    sendJson(response, 200, { imported });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/new') {
    sendJson(response, 200, conversation.newConversation(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/select') {
    const body = await readJson(request);
    const selected = conversation.selectConversation(learningDir, body && body.id);
    if (!selected) { sendJson(response, 404, { error: 'That chat was not found.' }); return; }
    sendJson(response, 200, selected);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/rename') {
    const body = await readJson(request);
    const renamed = conversation.renameConversation(learningDir, body && body.id, body && body.title);
    if (!renamed) { sendJson(response, 404, { error: 'That chat was not found, or the name was empty.' }); return; }
    sendJson(response, 200, renamed);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/pin') {
    const body = await readJson(request);
    const pinned = conversation.setPinnedConversation(learningDir, body && body.id, body && body.pinned);
    if (!pinned) { sendJson(response, 404, { error: 'That chat was not found.' }); return; }
    sendJson(response, 200, pinned);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/duplicate') {
    const body = await readJson(request);
    const copy = conversation.duplicateConversation(learningDir, body && body.id);
    if (!copy) { sendJson(response, 404, { error: 'That chat was not found.' }); return; }
    sendJson(response, 200, copy);
    return;
  }
  if (request.method === 'POST' && request.url === '/api/conversations/delete') {
    const body = await readJson(request);
    sendJson(response, 200, conversation.deleteConversation(learningDir, body && body.id));
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Reminders (web v57): page polls for due reminders, announces in
// chat, marks done. Local only.
async function handleReminders(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/reminders') {
    sendJson(response, 200, { reminders: reminders.openReminders(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/reminders/done') {
    const body = await readJson(request);
    sendJson(response, 200, { done: reminders.finishReminder(learningDir, body && body.id) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/reminders/delete') {
    const body = await readJson(request);
    const removed = reminders.deleteReminder(learningDir, body && body.id);
    sendJson(response, 200, { deleted: Boolean(removed) });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// To-do + notes (web v58): panel list, tick off, delete. Local only.
async function handleTodo(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/todo') {
    sendJson(response, 200, { items: todo.loadItems(learningDir) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/todo/done') {
    const body = await readJson(request);
    const done = todo.setDone(learningDir, body && body.id, !(body && body.done === false));
    sendJson(response, 200, { done: Boolean(done) });
    return;
  }
  if (request.method === 'POST' && request.url === '/api/todo/delete') {
    const body = await readJson(request);
    sendJson(response, 200, { deleted: Boolean(todo.deleteItem(learningDir, body && body.id)) });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Storage care (web v60): sizes by category; cleanup deletes only
// logs/traces/helpers, never lessons, chats, or the vault.
async function handleStorage(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/storage') {
    sendJson(response, 200, storageCare.storageReport(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/storage/clear-logs') {
    sendJson(response, 200, storageCare.clearLogs(learningDir));
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Answer style (web v70).
async function handleAnswerStyle(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/answer-style') {
    sendJson(response, 200, answerStyle.loadSettings(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/answer-style') {
    const body = await readJson(request);
    sendJson(response, 200, answerStyle.saveSettings(learningDir, body || {}));
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Local backup/restore (web v47): lessons, persona, memory, chats,
// permissions, schedule — never the vault or raw traces.
async function handleBackup(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  if (request.method === 'GET' && request.url === '/api/backup') {
    sendJson(response, 200, backup.exportBackup(learningDir));
    return;
  }
  if (request.method === 'POST' && request.url === '/api/backup/restore') {
    try {
      const body = await readJson(request, 8 * 1024 * 1024);
      const restored = backup.restoreBackup(learningDir, body);
      sendJson(response, 200, { restored });
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

// Offline status + project retrieval status. No model call, no network:
// this endpoint answers even when the internet is down, which is when
// the user most needs to know what still works.
async function handleOffline(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  sendJson(response, 200, {
    version: webVersion,
    modelReady: await getModelStatus(),
    offlineForced: process.env.DSAI_OFFLINE === '1' || process.env.DSAI_OFFLINE === 'true',
    worksOffline: ['local chat', 'lessons and learning', 'project file retrieval', 'local triage and routing', 'file and Office tools', 'instant answers and calculator', 'reminders, lists, habits and daily briefing', 'password generator and text tools', 'scheduled self-review (local)'],
    needsInternet: ['web search', 'browser web pages', 'Gemini cloud help and Gemini reflection'],
    learningPaused: learning.readState(learningDir).learningPaused === true
  });
}

async function handleRetrieval(request, response) {
  if (!isAllowedOrigin(request)) {
    sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
    return;
  }
  try {
    if (request.method === 'GET' && request.url.startsWith('/api/retrieval')) {
      const url = new URL(request.url, `http://${request.headers.host}`);
      const projectRoot = url.searchParams.get('projectRoot');
      if (!projectRoot) { sendJson(response, 400, { error: 'Provide a projectRoot query parameter.' }); return; }
      sendJson(response, 200, retrieval.getIndexStatus(projectRoot));
      return;
    }
    if (request.method === 'POST' && request.url === '/api/retrieval/reindex') {
      const body = await readJson(request);
      if (!body || typeof body.projectRoot !== 'string') {
        sendJson(response, 400, { error: 'Provide a projectRoot.' }); return;
      }
      sendJson(response, 200, retrieval.forceReindex(body.projectRoot));
      return;
    }
  } catch (error) {
    sendJson(response, 400, { error: error.message });
    return;
  }
  sendJson(response, 404, { error: 'Not found.' });
}

const server = http.createServer(async (request, response) => {
  if (!allowedHosts.has(request.headers.host)) {
    sendJson(response, 403, { error: 'This service is available only on this computer.' });
    return;
  }

  // Route on the pathname: the page cache-busts /api/status?t=...
  // (v33), and exact-matching request.url made every status poll
  // 404 — pill stuck on "Chat service unavailable" while chat
  // worked, and the update reload watcher never saw a version.
  const routePath = String(request.url || '').split('?')[0];
  try {
    if (request.method === 'GET' && routePath === '/') {
      const page = fs.readFileSync(pagePath);
      const useGzip = /\bgzip\b/.test(request.headers['accept-encoding'] || '');
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...(useGzip ? { 'Content-Encoding': 'gzip' } : {}),
        'Content-Security-Policy': "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
      });
      response.end(useGzip ? zlib.gzipSync(page) : page);
      return;
    }

    if (request.method === 'POST' && routePath === '/api/warmup') {
      if (!isAllowedOrigin(request)) {
        sendJson(response, 403, { error: 'Requests must come from the local DSAI chat.' });
        return;
      }
      const state = warmupState;
      if (state === 'not-started' || state === 'failed') {
        warmModel().catch(() => {});
      }
      sendJson(response, 202, { warmup: warmupState });
      return;
    }

    if (request.method === 'GET' && routePath === '/api/status') {
      const model = await getModelInfo();
      sendJson(response, 200, {
        modelReady: model.ready,
        contextBudget: modelSwitch.contextBudgetForModel(model.key),
        warmup: warmupState,
        version: webVersion,
        diskVersion: selfUpdate.diskWebVersion(),
        restartLog: selfUpdate.lastRestartLog(learningDir),
        restartFailure: selfUpdate.lastRestartFailure(learningDir),
        model,
        activeJob: Boolean(activeJobId)
      });
      return;
    }

    if (request.method === 'GET' && routePath === '/api/offline') {
      await handleOffline(request, response);
      return;
    }

    if (request.url.startsWith('/api/retrieval')) {
      await handleRetrieval(request, response);
      return;
    }

    if (request.method === 'POST' && routePath === '/api/chat') {
      await handleChat(request, response);
      return;
    }

    if (request.method === 'GET' && /^\/api\/jobs\/[0-9a-f-]+$/i.test(request.url)) {
      const jobId = request.url.slice('/api/jobs/'.length);
      const job = jobs.get(jobId);
      if (!job) {
        sendJson(response, 404, { error: 'This task has expired. Start a new request.' });
      } else {
        sendJson(response, 200, getPublicJob(job));
      }
      return;
    }

    const cancelMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/cancel$/i);
    if (cancelMatch) {
      await handleCancel(request, response, cancelMatch[1]);
      return;
    }

    const approvalMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/approval$/i);
    if (approvalMatch) {
      await handleApproval(request, response, approvalMatch[1]);
      return;
    }

    const feedbackMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/feedback$/i);
    if (feedbackMatch) {
      await handleFeedback(request, response, feedbackMatch[1]);
      return;
    }

    const verifyMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/verify$/i);
    if (verifyMatch) {
      await handleVerify(request, response, verifyMatch[1]);
      return;
    }

    if (request.url.startsWith('/api/backup')) {
      await handleBackup(request, response);
      return;
    }

    if (request.url.startsWith('/api/answer-style')) {
      await handleAnswerStyle(request, response);
      return;
    }
    if (request.url.startsWith('/api/storage')) {
      await handleStorage(request, response);
      return;
    }
    if (request.url.startsWith('/api/todo')) {
      await handleTodo(request, response);
      return;
    }
    if (request.url.startsWith('/api/reminders')) {
      await handleReminders(request, response);
      return;
    }
    if (request.url.startsWith('/api/conversation')) {
      await handleConversation(request, response);
      return;
    }

    if (request.url.startsWith('/api/persona')) {
      await handlePersona(request, response);
      return;
    }

    if (request.url.startsWith('/api/permissions')) {
      await handlePermissions(request, response);
      return;
    }

    if (request.url.startsWith('/api/vault')) {
      await handleVault(request, response);
      return;
    }

    if (request.url.startsWith('/api/automation')) {
      await handleAutomationSchedule(request, response);
      return;
    }

    if (request.url.startsWith('/api/update')) {
      await handleUpdate(request, response);
      return;
    }

    const loginDoneMatch = request.method === 'POST' &&
      request.url.match(/^\/api\/jobs\/([0-9a-f-]+)\/login-done$/i);
    if (loginDoneMatch) {
      await handleLoginDone(request, response, loginDoneMatch[1]);
      return;
    }

    if (request.url.startsWith('/api/browser-settings')) {
      await handleBrowserSettings(request, response);
      return;
    }

    const screenshotMatch = request.method === 'GET' &&
      request.url.match(/^\/api\/screenshots\/([\w.-]+)$/);
    if (screenshotMatch) {
      handleScreenshot(request, response, screenshotMatch[1]);
      return;
    }

    if (request.url.startsWith('/api/learning')) {
      await handleLearning(request, response);
      return;
    }

    if (request.url.startsWith('/api/review')) {
      await handleReview(request, response);
      return;
    }

    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    if (!response.headersSent) {
      sendJson(response, error.status || 500, {
        error: error.status ? error.message : 'The local chat service encountered an error.'
      });
    } else {
      response.destroy();
    }
  }
});

server.requestTimeout = 10 * 60 * 1000;
server.listen(port, host, () => {
  process.stdout.write(`DSAI local chat v${webVersion} listening at http://${host}:${port}\n`);
});

// Scheduled self-review timer: every 15 minutes, check whether a review
// is due and, if so, run it locally only — never Gemini, never any
// external action, and nothing is applied without user approval in the
// Learning panel. Unref'd so the timer alone never keeps the process up.
const reviewTimer = setInterval(() => {
  try {
    const result = learning.runSelfReviewIfDue(learningDir, { source: 'scheduled-local' });
    if (result.review) process.stdout.write(`DSAI self-review ${result.review.id}: ${result.review.proposals.length} proposal(s) awaiting review.\n`);
  } catch (error) {
    process.stdout.write(`DSAI self-review failed (local only, no data sent): ${error.message}\n`);
  }
}, 15 * 60 * 1000);
reviewTimer.unref();

// Automation schedule timer (off by default): a due non-financial
// recipe runs only when account-read is Always allowed and no job
// is active; the one-sentence result is stored in the schedule
// file for the panel. Bank recipes are never scheduled.
const automationTimer = setInterval(async () => {
  try {
    const schedule = automation.loadSchedule(learningDir);
    if (!automation.scheduleDue(schedule) || activeJobId) return;
    if (!permissions.isAlwaysAllowed(learningDir, 'account-read')) {
      automation.recordRun(learningDir,
        'Skipped: account-read is not Always allowed, so scheduled automation did not run.');
      return;
    }
    const request = automation.detectAutomationRequest(
      schedule.recipeId === 'linkedin-digest' ? 'check my LinkedIn' : 'check my github notifications');
    if (!request || request.financial) return;
    cleanJobs();
    const job = {
      id: crypto.randomUUID(),
      messages: [{ role: 'user', content: `Scheduled automation: ${schedule.recipeId}` }],
      capabilities: ['browser'],
      offline: false,
      projectRoot: null,
      project: null,
      state: 'processing',
      stage: 'automation_scheduled',
      stageStartedAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      scheduled: true
    };
    jobs.set(job.id, job);
    activeJobId = job.id;
    try {
      await resolveBrowserMode(job);
      const result = await runAutomationChain(job, request);
      updateJob(job, 'complete', { answer: result.reply, loginPrompt: null });
      automation.recordRun(learningDir, result.reply.split('\n')[0]);
      process.stdout.write(`DSAI scheduled automation: ${result.reply.split('\n')[0]}\n`);
    } finally {
      if (activeJobId === job.id) {
        activeJobId = null;
        mcpRegistry.scheduleClose();
      }
    }
  } catch (error) {
    process.stdout.write(`DSAI scheduled automation failed (local only): ${error.message}\n`);
  }
}, 5 * 60 * 1000);
automationTimer.unref();

// Self-update auto-check (opt-in toggle, off by default): every
// 30 minutes, if auto-update is on and no job is running, check
// and apply when an update is waiting. The open page notices the
// new version, reloads, and says "Updated to vN". Never mid-job.
const updateTimer = setInterval(async () => {
  try {
    if (activeJobId || updateApplying) return;
    if (!selfUpdate.loadSettings(learningDir).autoUpdate) return;
    const check = await selfUpdate.checkForUpdate({
      learningDir, runningVersion: webVersion
    });
    // Restart-needed counts: a downloaded update whose restart
    // never took effect must be retried, not read as up to date.
    if ((check.behind <= 0 && check.state !== 'restart-needed') ||
        activeJobId || updateApplying) return;
    updateApplying = true;
    try {
      const result = await selfUpdate.applyUpdate({
        learningDir,
        port,
        runningVersion: webVersion,
        isBusy: () => Boolean(activeJobId)
      });
      process.stdout.write(`DSAI auto-update: ${result.message}\n`);
    } finally {
      updateApplying = false;
    }
  } catch (error) {
    process.stdout.write(`DSAI auto-update failed (local only): ${error.message}\n`);
  }
}, 30 * 60 * 1000);
updateTimer.unref();

function shutdown() {
  mcpRegistry.close();
  server.close(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
