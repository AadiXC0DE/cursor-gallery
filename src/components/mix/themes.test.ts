import { describe, expect, it } from "vitest";
import { getPacks } from "@/lib/art/load";
import { ROLE_IDS } from "@/lib/art/roles";
import { decodeMix, encodeMix, mixQuery, readMixLink } from "@/lib/mix";
import { deal, START, THEMES, withFriends } from "./themes";

const packs = getPacks().map(({ id }) => id);
const start = decodeMix(ROLE_IDS.map((role) => START[role]).join("."), packs);

describe("mix themes", () => {
  it("only name packs that exist", () => {
    expect(encodeMix(start).split(".")).toEqual(
      ROLE_IDS.map((role) => START[role])
    );
    for (const { packs: named = [] } of THEMES)
      for (const id of named) expect(packs).toContain(id);
  });

  it.each(THEMES)("$name keeps to its rule", (theme) => {
    const mix = deal(theme, packs, start);
    const used = new Set(Object.values(mix));
    if (theme.odd) expect(used.size).toBe(2);
    else if (theme.packs)
      expect([...used].sort()).toEqual([...theme.packs].sort());
    else expect(used.size).toBe(13);
    for (const role of ROLE_IDS)
      for (const friend of withFriends(role))
        expect(mix[friend]).toBe(mix[role]);
  });

  it("leaves locked pointers alone", () => {
    for (const theme of THEMES)
      expect(deal(theme, packs, start, ["arrow", "wait"])).toMatchObject({
        arrow: START.arrow,
        wait: START.wait,
      });
  });
});

describe("mix links", () => {
  it("carry the set and the name", () => {
    expect(readMixLink(mixQuery(start, " Sam & the  cat "), packs)).toEqual({
      mix: start,
      name: "Sam & the cat",
    });
  });

  it("still read the old ones, with no name", () => {
    expect(readMixLink(`?set=${encodeMix(start)}`, packs)).toEqual({
      mix: start,
      name: "",
    });
    expect(readMixLink("?other=1")).toBeNull();
  });
});
