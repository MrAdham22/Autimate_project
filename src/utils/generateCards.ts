export type MemoryCard = {
  id: number;
  symbol: string;
  isFlipped: boolean;
  isMatched: boolean;
};

const SYMBOLS = [
  '🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🦁', '🐸', // 8 for easy
  '🐵', '🐷', // 2 more for hard
];

export function generateCards(difficulty: 'easy' | 'hard'): MemoryCard[] {
  const pairCount = difficulty === 'easy' ? 8 : 10;
  const symbols = SYMBOLS.slice(0, pairCount);
  let cards: MemoryCard[] = [];
  let id = 1;
  symbols.forEach(symbol => {
    cards.push({ id: id++, symbol, isFlipped: false, isMatched: false });
    cards.push({ id: id++, symbol, isFlipped: false, isMatched: false });
  });
  // Shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
} 