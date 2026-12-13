// The topic registry: every worksheet type beyond the original core skills.
import { arithmeticTopics } from "./arithmetic";
import { fractionTopics } from "./fractions";
import { integerAlgebraTopics } from "./integers-algebra";
import { geometryTopics } from "./geometry";
import { measurementTopics } from "./measurement";
import { numberSenseTopics } from "./number-sense";
import type { TopicDef } from "./types";

export type { Level, Params, Rendered, TopicDef, TopicStrand } from "./types";
export { normAnswer } from "./util";

export const topics: TopicDef[] = [
  ...arithmeticTopics,
  ...numberSenseTopics,
  ...fractionTopics,
  ...integerAlgebraTopics,
  ...measurementTopics,
  ...geometryTopics,
];

const byId = new Map(topics.map((t) => [t.id, t]));

export function topicById(id: string | undefined): TopicDef | undefined {
  return id ? byId.get(id) : undefined;
}
