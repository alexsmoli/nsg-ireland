/** Puts an element's children in a random order, so every guide gets a turn at the front. */
export const shuffleChildren = (parent: Element): HTMLElement[] => {
  const items = [...parent.children] as HTMLElement[];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  parent.append(...items);
  return items;
};
