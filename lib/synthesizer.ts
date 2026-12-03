import { ReviewTone } from "@/types/shop";

function formatTagsEnglish(tags: string[]): string {
  const cleaned = tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (cleaned.length === 0) return "attentive service";
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} and ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(", ")} and ${cleaned[cleaned.length - 1]}`;
}

function formatTagsHinglish(tags: string[]): string {
  const cleaned = tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (cleaned.length === 0) return "acchi service";
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} aur ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(", ")} aur ${cleaned[cleaned.length - 1]}`;
}

const HINGLISH_TEMPLATES = [
  (shop: string, tags: string[]) =>
    `Aaj ${shop} visit kiya aur experience bahut accha raha. Yahan ka ${formatTagsHinglish(tags)} kaafi pasand aaya. Staff ka vyavahar polite aur helpful tha. Zaroor phir se aana chahunga.`,
  (shop: string, tags: string[]) =>
    `${shop} par bahut accha anubhav raha. ${formatTagsHinglish(tags)} ne visit ko yaadgar bana diya. Quality aur cleanliness dono hi behtareen the. Sabhi ko recommend karta hoon.`,
  (shop: string, tags: string[]) =>
    `${shop} ek bharosemand jagah hai. Yahan ki service aur khaaskar ${formatTagsHinglish(tags)} bahut accha laga. Poori team kaafi cooperative hai.`,
  (shop: string, tags: string[]) =>
    `Mera ${shop} ka pehla visit bahut accha raha. ${formatTagsHinglish(tags)} kaafi impressive tha aur mahol bhi shant aur vyavasthit laga.`,
  (shop: string, tags: string[]) =>
    `Family ke saath ${shop} gaye the aur sabhi ko yahan ka ${formatTagsHinglish(tags)} bahut pasand aaya. Service samay par aur samajhdari se di gayi.`,
  (shop: string, tags: string[]) =>
    `${shop} mein customer care aur ${formatTagsHinglish(tags)} dono hi bahut acche hain. Har cheez ka dhyan rakha gaya. Zaroor visit karein.`,
];

const SHORT_TEMPLATES = [
  (shop: string, tags: string[]) =>
    `Pleasant visit to ${shop}. Appreciated the ${formatTagsEnglish(tags)}. Would gladly recommend.`,
  (shop: string, tags: string[]) =>
    `Very good ${formatTagsEnglish(tags)} at ${shop}. Courteous team and smooth experience.`,
  (shop: string, tags: string[]) =>
    `Satisfied with my visit to ${shop}. The ${formatTagsEnglish(tags)} stood out.`,
  (shop: string, tags: string[]) =>
    `Reliable service and commendable ${formatTagsEnglish(tags)} at ${shop}. Will visit again.`,
  (shop: string, tags: string[]) =>
    `Well-managed experience at ${shop}, especially the ${formatTagsEnglish(tags)}.`,
  (shop: string, tags: string[]) =>
    `Thoughtful service and notable ${formatTagsEnglish(tags)} at ${shop}. Recommended.`,
];

const STORY_TEMPLATES = [
  (shop: string, tags: string[]) =>
    `Visited ${shop} recently and had a very pleasant experience. The ${formatTagsEnglish(tags)} stood out throughout the visit. Everything was handled courteously and professionally from start to finish. I would gladly recommend ${shop} to others.`,
  (shop: string, tags: string[]) =>
    `Had a rewarding visit to ${shop}. The team was attentive, and I particularly appreciated the ${formatTagsEnglish(tags)}. A dependable place with consistent standards that makes every visit comfortable.`,
  (shop: string, tags: string[]) =>
    `My experience at ${shop} was very positive. From the ${formatTagsEnglish(tags)} to the respectful customer service, everything was well organized. Looking forward to visiting again.`,
  (shop: string, tags: string[]) =>
    `Really appreciated the attention to detail at ${shop}. The ${formatTagsEnglish(tags)} made the visit smooth and worthwhile. Happy to recommend this place to friends and family.`,
  (shop: string, tags: string[]) =>
    `Visited ${shop} with high expectations and left very satisfied. The ${formatTagsEnglish(tags)} and courteous assistance made the entire visit effortless.`,
  (shop: string, tags: string[]) =>
    `Consistently good standards at ${shop}. The staff took time to assist us properly, and the ${formatTagsEnglish(tags)} made a strong impression.`,
];

const CONSTRUCTIVE_TEMPLATES = [
  (shop: string, tags: string[]) =>
    `Visited ${shop} recently. I appreciated the ${formatTagsEnglish(tags)}, and hope to share feedback so the overall experience can be even smoother next time.`,
  (shop: string, tags: string[]) =>
    `Stopped by ${shop}. The ${formatTagsEnglish(tags)} was notable, though there is room for a few improvements in the overall visit.`,
];

/**
 * Generates varied suggested review drafts based on selected highlights,
 * chosen language/tone, and rating without external model dependencies.
 */
export function generateVariedReview(
  shopName: string,
  selectedTags: string[],
  customTags: string[] = [],
  tone: ReviewTone = "standard",
  rating: number = 5
): string {
  const allTags = [...selectedTags, ...customTags]
    .map((t) => t.trim())
    .filter(Boolean);
  const tags = allTags.length > 0 ? allTags : ["courteous service", "clean premises"];
  const shuffledTags = [...tags].sort(() => 0.5 - Math.random());

  if (rating <= 3 && tone === "standard") {
    const fn =
      CONSTRUCTIVE_TEMPLATES[
        Math.floor(Math.random() * CONSTRUCTIVE_TEMPLATES.length)
      ];
    return fn(shopName, shuffledTags);
  }

  if (tone === "shorter") {
    const fn =
      SHORT_TEMPLATES[Math.floor(Math.random() * SHORT_TEMPLATES.length)];
    return fn(shopName, shuffledTags);
  }

  if (tone === "hinglish") {
    const fn =
      HINGLISH_TEMPLATES[Math.floor(Math.random() * HINGLISH_TEMPLATES.length)];
    return fn(shopName, shuffledTags);
  }

  const fn = STORY_TEMPLATES[Math.floor(Math.random() * STORY_TEMPLATES.length)];
  return fn(shopName, shuffledTags);
}
