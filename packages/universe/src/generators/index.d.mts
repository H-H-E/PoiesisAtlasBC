export const generatorRegistry: { id: string; family: string }[];
export function generateWorksheetById(
  id: string,
  opts: { seed: string },
): {
  manifest: {
    problemText: string;
    correctAnswer: { value: string; canonical: { unit?: string } };
    workedSolution: { text: string }[];
  }[];
};
