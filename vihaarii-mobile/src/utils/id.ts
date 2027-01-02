let counter = 1;

export function createLocalId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

export function resetIdCounterForTests(): void {
  counter = 1;
}
