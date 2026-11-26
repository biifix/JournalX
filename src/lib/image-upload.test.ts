import { describe, expect, it } from "vitest";
import { imageProblem, MAX_IMAGE_BYTES } from "./image-upload";

describe("imageProblem", () => {
  it("accepts common screenshot types under 10 MB", () => {
    expect(imageProblem({ name: "a.png", type: "image/png", size: 1000 })).toBeNull();
    expect(imageProblem({ name: "a.jpg", type: "image/jpeg", size: MAX_IMAGE_BYTES })).toBeNull();
  });
  it("rejects other types and oversized files", () => {
    expect(imageProblem({ name: "a.pdf", type: "application/pdf", size: 10 })).toMatch(/isn't a PNG/);
    expect(imageProblem({ name: "big.png", type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toMatch(/over 10 MB/);
  });
});
