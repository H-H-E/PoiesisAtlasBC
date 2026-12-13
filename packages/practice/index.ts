export const skills = ["mixed", "compare", "add"] as const;
export type Skill = (typeof skills)[number];
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
export function worksheet(skill: Skill, seed: number, count = 8) {
  if (
    !skills.includes(skill) ||
    !Number.isSafeInteger(seed) ||
    seed < 1 ||
    seed > 2147483646 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 12
  )
    throw new RangeError("Invalid worksheet settings");
  const draw = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
  const pool: { prompt: string; answer: string }[] = [];
  for (let b = 2; b <= 10; b++)
    for (let a = 1; a < b; a++) {
      if (gcd(a, b) !== 1) continue;
      if (skill === "mixed") {
        const whole = 1 + draw(3);
        pool.push({
          prompt: whole * b + a + "/" + b,
          answer: whole + " " + a + "/" + b,
        });
        continue;
      }
      for (let d = 2; d <= 10; d++)
        for (let c = 1; c < d; c++) {
          if (b === d || gcd(c, d) !== 1) continue;
          const sum = a * d + b * c,
            k = gcd(sum, b * d);
          pool.push({
            prompt:
              a + "/" + b + (skill === "add" ? " + " : " ___ ") + c + "/" + d,
            answer:
              skill === "compare"
                ? a * d > b * c
                  ? ">"
                  : "<"
                : sum / k + "/" + (b * d) / k,
          });
        }
    }
  return Array.from(
    { length: count },
    () => pool.splice(draw(pool.length), 1)[0],
  );
}
