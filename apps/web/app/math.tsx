import katex from "katex";
export function Formula({ value }: { value: string }) {
  return (
    <span
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(value, {
          throwOnError: false,
          trust: false,
          maxExpand: 500,
        }),
      }}
    />
  );
}
export function Text({ value }: { value: string }) {
  return (
    <>
      {value
        .split(/\\\((.*?)\\\)/g)
        .map((t, i) => (i % 2 ? <Formula key={i} value={t} /> : t))}
    </>
  );
}
