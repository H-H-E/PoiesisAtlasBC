type Difficulty = "basic" | "advanced";
export function equations(random: () => number) {
  interface GeneratedEquation {
    left: string;
    right: string;
    solution: number;
  }

  function randomInt(min: number, max: number): number {
    return Math.floor(random() * (max - min + 1)) + min;
  }

  function randomNonZero(min: number, max: number): number {
    let val = randomInt(min, max);
    while (val === 0) {
      val = randomInt(min, max);
    }
    return val;
  }

  function formatLinearTerm(coefficient: number): string {
    if (coefficient === 1) return "x";
    if (coefficient === -1) return "-x";
    return `${coefficient} * x`;
  }

  function appendConstant(expression: string, constant: number): string {
    if (constant === 0) return expression;
    return constant > 0
      ? `${expression} + ${constant}`
      : `${expression} - ${Math.abs(constant)}`;
  }

  function generateOneStepAddSub(difficulty: Difficulty): GeneratedEquation {
    const solution = randomInt(-20, 20);
    const constant =
      difficulty === "basic" ? randomNonZero(1, 10) : randomNonZero(-15, 15);

    if (random() > 0.5) {
      return {
        left: appendConstant("x", constant),
        right: String(solution + constant),
        solution,
      };
    }

    return {
      left: appendConstant("x", -constant),
      right: String(solution - constant),
      solution,
    };
  }

  function generateOneStepMultDiv(difficulty: Difficulty): GeneratedEquation {
    const coefficient =
      difficulty === "basic" ? randomNonZero(2, 5) : randomNonZero(2, 10);

    if (random() > 0.5) {
      const solution = randomInt(-15, 15);
      return {
        left: `${coefficient} * x`,
        right: String(coefficient * solution),
        solution,
      };
    }

    const quotient = randomInt(-12, 12);
    return {
      left: `x / ${coefficient}`,
      right: String(quotient),
      solution: quotient * coefficient,
    };
  }

  function generateTwoStep(difficulty: Difficulty): GeneratedEquation {
    const solution = randomInt(-15, 15);
    const coefficient =
      difficulty === "basic" ? randomNonZero(2, 5) : randomNonZero(2, 8);
    const constant =
      difficulty === "basic" ? randomNonZero(1, 10) : randomNonZero(-12, 12);

    return {
      left: appendConstant(`${coefficient} * x`, constant),
      right: String(coefficient * solution + constant),
      solution,
    };
  }

  function generateVariablesBothSides(
    difficulty: Difficulty,
  ): GeneratedEquation {
    const solution = randomInt(-12, 12);
    const leftCoeff =
      difficulty === "basic" ? randomNonZero(2, 5) : randomNonZero(2, 8);
    const rightCoeff = randomNonZero(1, leftCoeff - 1);
    const leftConst =
      difficulty === "basic" ? randomInt(-8, 8) : randomInt(-12, 12);
    const rightConst = leftConst + (leftCoeff - rightCoeff) * solution;

    return {
      left: appendConstant(formatLinearTerm(leftCoeff), leftConst),
      right: appendConstant(formatLinearTerm(rightCoeff), rightConst),
      solution,
    };
  }

  function generateDistributive(difficulty: Difficulty): GeneratedEquation {
    const solution = randomInt(-10, 10);
    const outerCoeff =
      difficulty === "basic" ? randomNonZero(2, 4) : randomNonZero(2, 6);
    const innerCoeff = randomNonZero(1, 3);
    const innerConst = randomInt(-5, 5);
    const innerExpr = appendConstant(`${innerCoeff} * x`, innerConst);
    const result = outerCoeff * (innerCoeff * solution + innerConst);

    return {
      left: `${outerCoeff} * (${innerExpr})`,
      right: String(result),
      solution,
    };
  }

  return {
    one_step_add_sub: generateOneStepAddSub,
    one_step_mult_div: generateOneStepMultDiv,
    two_step: generateTwoStep,
    variables_both_sides: generateVariablesBothSides,
    distributive: generateDistributive,
  };
}
