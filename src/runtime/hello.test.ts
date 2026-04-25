import { describe, expect, it } from "vitest";
import { hello } from "@/runtime/hello";

describe("hello", () => {
  it("greets the given name", () => {
    expect(hello("world")).toBe("hi world");
  });
});
