export type SecretLairAvatar = {
  id: string;
  label: string;
  theme: 'obsidian' | 'zine';
  src: string;
};

export const SECRET_LAIR_AVATARS: SecretLairAvatar[] = [
  { id: 'obsidian-wizard-owl', label: 'Wizard Owl', theme: 'obsidian', src: '/avatars/obsidian/wizard-owl.png' },
  { id: 'obsidian-skeletal-guitarist', label: 'Skeletal Guitarist', theme: 'obsidian', src: '/avatars/obsidian/skeletal-guitarist.png' },
  { id: 'obsidian-punk-goblin', label: 'Punk Goblin', theme: 'obsidian', src: '/avatars/obsidian/punk-goblin.png' },
  { id: 'obsidian-lightning-dragon', label: 'Lightning Dragon', theme: 'obsidian', src: '/avatars/obsidian/lightning-dragon.png' },
  { id: 'zine-coffee-cat', label: 'Coffee Cat', theme: 'zine', src: '/avatars/zine/coffee-cat.png' },
  { id: 'zine-frog-wizard-dj', label: 'Frog Wizard DJ', theme: 'zine', src: '/avatars/zine/frog-wizard-dj.png' },
  { id: 'zine-smiling-mushroom', label: 'Smiling Mushroom', theme: 'zine', src: '/avatars/zine/smiling-mushroom.png' },
  { id: 'zine-headphone-sun-star', label: 'Headphone Sun-Star', theme: 'zine', src: '/avatars/zine/headphone-sun-star.png' },
];

export type ProfileAvatarChoice =
  | { kind: 'secret-lair'; id: string; label: string; src: string }
  | { kind: 'card-art'; label: string; src: string }
  | null;

export function scryfallArtUrl(cardName: string): string {
  return `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(cardName.trim())}&format=image&version=art_crop`;
}
