export function secureIndex(maximum: number): number {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 0x100000000)
    throw new Error("Invalid random range");
  const limit = Math.floor(0x100000000 / maximum) * maximum;
  const values = new Uint32Array(1);
  do {
    crypto.getRandomValues(values);
  } while (values[0]! >= limit);
  return values[0]! % maximum;
}
export const words = [
  "acorn",
  "amber",
  "anchor",
  "apple",
  "apricot",
  "arrow",
  "aspen",
  "atlas",
  "autumn",
  "badger",
  "bamboo",
  "barley",
  "beacon",
  "birch",
  "bison",
  "blossom",
  "breeze",
  "brook",
  "cactus",
  "canyon",
  "cedar",
  "cherry",
  "cinder",
  "citrus",
  "clover",
  "cobalt",
  "comet",
  "copper",
  "coral",
  "cosmos",
  "crane",
  "cricket",
  "crystal",
  "cypress",
  "daisy",
  "delta",
  "desert",
  "dolphin",
  "dune",
  "eagle",
  "earth",
  "elm",
  "ember",
  "falcon",
  "fern",
  "finch",
  "fjord",
  "flint",
  "forest",
  "fossil",
  "fox",
  "frost",
  "garden",
  "garnet",
  "ginger",
  "glacier",
  "gold",
  "granite",
  "grove",
  "harbor",
  "hazel",
  "heron",
  "honey",
  "horizon",
  "indigo",
  "iris",
  "island",
  "ivory",
  "jade",
  "jasmine",
  "juniper",
  "kestrel",
  "lagoon",
  "larch",
  "lark",
  "laurel",
  "lavender",
  "lemon",
  "lilac",
  "linen",
  "lotus",
  "lunar",
  "maple",
  "marble",
  "marsh",
  "meadow",
  "melon",
  "meteor",
  "mint",
  "mist",
  "moon",
  "moss",
  "nectar",
  "oak",
  "oasis",
  "ocean",
  "olive",
  "onyx",
  "opal",
  "orchid",
  "osprey",
  "otter",
  "panda",
  "pearl",
  "pebble",
  "pepper",
  "petal",
  "pine",
  "plum",
  "poppy",
  "quartz",
  "raven",
  "reef",
  "river",
  "robin",
  "ruby",
  "sage",
  "satin",
  "silver",
  "solar",
  "sparrow",
  "spruce",
  "stone",
  "storm",
  "summit",
  "tiger",
  "timber",
  "topaz",
  "tulip",
  "valley",
  "velvet",
  "violet",
  "willow",
  "winter",
  "wren",
  "zephyr",
];
export type GeneratorOptions = {
  mode: "password" | "passphrase" | "pin";
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  wordCount: number;
  separator: string;
  capitalize: boolean;
  appendNumber: boolean;
  customCharacters: string;
};
export const defaultGenerator: GeneratorOptions = {
  mode: "password",
  length: 24,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: true,
  wordCount: 8,
  separator: "-",
  capitalize: false,
  appendNumber: false,
  customCharacters: "",
};
export function generate(options: GeneratorOptions): {
  value: string;
  entropy: number;
} {
  if (options.mode === "passphrase") {
    if (
      !Number.isInteger(options.wordCount) ||
      options.wordCount < 4 ||
      options.wordCount > 16 ||
      options.separator.length > 5
    )
      throw new Error("Choose 4–16 words and a separator up to 5 characters.");
    let value = Array.from({ length: options.wordCount }, () => {
      const word = words[secureIndex(words.length)]!;
      return options.capitalize ? word[0]!.toUpperCase() + word.slice(1) : word;
    }).join(options.separator);
    if (options.appendNumber) value += secureIndex(10).toString();
    return {
      value,
      entropy:
        options.wordCount * Math.log2(words.length) +
        (options.appendNumber ? Math.log2(10) : 0),
    };
  }
  if (
    !Number.isInteger(options.length) ||
    options.length < (options.mode === "pin" ? 4 : 8) ||
    options.length > 128
  )
    throw new Error("Invalid length");
  if (
    options.customCharacters.length > 64 ||
    /[^\x21-\x7e]/.test(options.customCharacters)
  )
    throw new Error(
      "Custom characters must be up to 64 printable ASCII characters.",
    );
  const sets =
    options.mode === "pin"
      ? ["0123456789"]
      : [
          options.uppercase ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : "",
          options.lowercase ? "abcdefghijklmnopqrstuvwxyz" : "",
          options.numbers ? "0123456789" : "",
          options.symbols ? "!@#$%^&*()-_=+[]{}:,.?" : "",
          options.customCharacters,
        ]
          .map((s) =>
            options.excludeAmbiguous ? s.replace(/[Il1O0o]/g, "") : s,
          )
          .filter(Boolean);
  if (!sets.length) throw new Error("Select at least one character set.");
  const alphabet = [...new Set(sets.join(""))].join("");
  // Rejection samples uniformly from strings satisfying every selected character set.
  let value: string;
  do {
    value = Array.from(
      { length: options.length },
      () => alphabet[secureIndex(alphabet.length)],
    ).join("");
  } while (!sets.every((set) => [...value].some((c) => set.includes(c))));
  let validStrings = 0n;
  for (let mask = 0; mask < 1 << sets.length; mask++) {
    const excluded = new Set<string>();
    let count = 0;
    sets.forEach((set, index) => {
      if (mask & (1 << index)) {
        count++;
        for (const c of set) excluded.add(c);
      }
    });
    const available = [...alphabet].filter((c) => !excluded.has(c)).length;
    const possibilities = BigInt(available) ** BigInt(options.length);
    validStrings += count % 2 ? -possibilities : possibilities;
  }
  return { value, entropy: Math.log2(Number(validStrings)) };
}
