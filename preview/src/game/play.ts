export type Play = {
  add: (player: 0 | 1, amount: number) => void;
  scores: () => [number, number];
  left: () => number;
  poke: (amount?: number) => void;
  win: (line: string) => void;
  fail: (line: string) => void;
  running: () => boolean;
};

export type GameId =
  | "catch"
  | "glide"
  | "feed"
  | "stack"
  | "pour"
  | "drum"
  | "fold"
  | "cloud"
  | "tag"
  | "hide"
  | "ink"
  | "ghost"
  | "turtle"
  | "lion"
  | "qilin";

export type GameInfo = {
  id: GameId;
  title: string;
  group: "party" | "boss";
  where: string;
  rule: string;
  learned: string;
  solo?: boolean;
};

export const GAMES: GameInfo[] = [
  {
    id: "catch",
    title: "Lantern Catch",
    group: "party",
    where: "Night market",
    rule: "Tap lanterns on your half. Skip the ink drops. Chains score more.",
    learned: "Falling-catch rounds, the kind that stay fun for one minute.",
  },
  {
    id: "glide",
    title: "Umbrella Glide",
    group: "party",
    where: "Between isles",
    rule: "Hold to rise on the umbrella, release to dive. Thread rings, miss the rocks.",
    learned: "Hold-to-fly, like the glide races people replay.",
  },
  {
    id: "feed",
    title: "Feeding Frenzy",
    group: "party",
    where: "Restaurant village",
    rule: "Each creature wants one dish. Serve it before the bar runs out.",
    learned: "Order tickets, the rush from kitchen party games.",
  },
  {
    id: "stack",
    title: "Stone Stack",
    group: "party",
    where: "Garden path",
    rule: "Tap to drop the sliding stone. Line it up or the tower gets thinner.",
    learned: "Timing drops, the stack game everyone already understands.",
  },
  {
    id: "pour",
    title: "Perfect Tea",
    group: "party",
    where: "Tea house",
    rule: "Hold to pour. Let go inside the gold band. Closer is better.",
    learned: "Stop-the-fill precision, short and tense.",
  },
  {
    id: "drum",
    title: "Drum Rhythm",
    group: "party",
    where: "The fair",
    rule: "Tap your drum when the note lands on the line. Perfect hits pay double.",
    learned: "A scrolling beat, stripped to one button.",
  },
  {
    id: "fold",
    title: "Paper Fold",
    group: "party",
    where: "Umbrella workshop",
    rule: "Watch the folds, then repeat them. The pattern grows.",
    learned: "A growing pattern, the memory race from party boards.",
  },
  {
    id: "cloud",
    title: "Cloud Jump",
    group: "party",
    where: "Sky castle",
    rule: "Bounce upward. Hold the left or right of your half to steer.",
    learned: "Endless bounce, scored by how high you get.",
  },
  {
    id: "tag",
    title: "Koi Pond Tag",
    group: "party",
    where: "Lotus pond",
    rule: "Drag your pad to swim. The ribbon is 'it'. Tag to pass it on.",
    learned: "Local tag: less time wearing the ribbon wins.",
  },
  {
    id: "hide",
    title: "Umbrella Hide",
    group: "party",
    where: "Garden",
    rule: "Hider picks a spot. Seeker searches. Then you swap.",
    learned: "Short hide-and-seek rounds, not a long hunt.",
  },
  {
    id: "ink",
    title: "Ink Flood Dragon",
    group: "boss",
    where: "Dark mountain",
    rule: "Slide the umbrella to bat ink away. Catch three gold lanterns to seal it.",
    learned: "A defender bout: survive the pattern, then finish the objective.",
    solo: true,
  },
  {
    id: "ghost",
    title: "Hungry Ghost King",
    group: "boss",
    where: "Haunted house",
    rule: "Memorise the offering, then tap it in order while the hands are away.",
    learned: "Memory plus a tell, the way good bosses teach a pattern.",
    solo: true,
  },
  {
    id: "turtle",
    title: "Storm Turtle",
    group: "boss",
    where: "Sky castle",
    rule: "Stand on the calm plate. Step off when lightning marks it. Soothe three orbs.",
    learned: "Telegraphed danger, then a hold to finish.",
    solo: true,
  },
  {
    id: "lion",
    title: "Paper Fire Lion",
    group: "boss",
    where: "The fair",
    rule: "Drum the phrase it shows, then pour water. Lift off when the flare comes.",
    learned: "Two phases. Learn one, then the fight changes.",
    solo: true,
  },
  {
    id: "qilin",
    title: "Shadow Qilin",
    group: "boss",
    where: "Mountain peak",
    rule: "Light lanterns as the spark passes, then counter the shadow it shows.",
    learned: "A path check, then a readable rock-paper-scissors.",
    solo: true,
  },
];
