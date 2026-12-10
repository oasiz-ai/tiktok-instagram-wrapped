export const WRAPPED_DOMAIN = "instagram-wrapped.com";
export const WRAPPED_URL = `https://${WRAPPED_DOMAIN}/`;

export async function storyFile(canvas: HTMLCanvasElement, year: number): Promise<File> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not make the story image");
  return new File([blob], `instagram-wrapped-${year}.png`, { type: "image/png" });
}
