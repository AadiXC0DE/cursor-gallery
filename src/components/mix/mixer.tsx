"use client";

import { Dices, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CopyButton } from "@/components/code/copy-button";
import { WearButton } from "@/components/hand/wear-button";
import { DownloadPack } from "@/components/packs/download";
import type { PackSummary } from "@/components/packs/specimen";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { packRules } from "@/lib/art/pack-rules";
import { ROLE_IDS, type Role } from "@/lib/art/roles";
import {
  cleanName,
  decodeMix,
  encodeMix,
  mixQuery,
  NAME_LENGTH,
  readMixLink,
  type Mix,
} from "@/lib/mix";
import { sheetUrl } from "@/lib/sheet";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Picker } from "./picker";
import { spinTime, Stage, type Spin } from "./stage";
import { deal, START, THEMES, withFriends, type Theme } from "./themes";
import { Trial } from "./trial";

interface Look {
  mix: Mix;
  name: string;
  ground: Ground;
}

/** How many steps back you can take. */
const MEMORY = 40;

const same = (a: Mix, b: Mix) => encodeMix(a) === encodeMix(b);

/** The reels' picture is only fetched when someone goes for the handle. */
let reels: Promise<void> | undefined;
const loadReels = () =>
  (reels ??= new Promise<void>((resolve) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => {
      reels = undefined;
      resolve();
    };
    image.src = sheetUrl("packs");
  }));

/** Letters every system can put in a file name and an installer. */
const plain = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^a-z0-9 ]/gi, "")
    .replace(/ +/g, " ")
    .trim() || "My Mix";

export function Mixer({ packs }: { packs: PackSummary[] }) {
  const ids = useMemo(() => packs.map(({ id }) => id), [packs]);
  const names = useMemo(
    () => Object.fromEntries(packs.map(({ id, name }) => [id, name])),
    [packs]
  );
  const [look, setLook] = useState<Look>(() => ({
    mix: decodeMix(ROLE_IDS.map((role) => START[role]).join("."), ids),
    name: "Lost property",
    ground: "lemon",
  }));
  const { mix, name, ground } = look;
  const [past, setPast] = useState<Look[]>([]);
  const [role, setRole] = useState<Role>("arrow");
  const [drawer, setDrawer] = useState(false);
  const [locked, setLocked] = useState<Role[]>([]);
  const [spin, setSpin] = useState<Spin | null>(null);
  const [note, setNote] = useState(
    "Press any pointer to swap it. Keep the ones you like and shuffle the rest."
  );
  // Each pack's real cursors are a separate file, fetched when first needed.
  const [ready, setReady] = useState<string[]>([]);
  const need = (id: string) =>
    setReady((list) => (list.includes(id) ? list : [...list, id]));
  const last = useRef("");
  const turns = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const link = readMixLink(window.location.search, ids);
    if (!link) return;
    const timer = setTimeout(() => {
      const theme = THEMES.find((each) => each.name === link.name);
      setLook((now) => ({
        ...link,
        ground: theme?.ground ?? now.ground,
      }));
      setNote("Somebody made this one for you. Change what you like.");
    });
    return () => clearTimeout(timer);
  }, [ids]);
  useEffect(() => () => clearTimeout(settle.current), []);

  const show = (next: Look) => {
    setLook(next);
    window.history.replaceState(
      window.history.state,
      "",
      mixQuery(next.mix, next.name)
    );
  };
  const change = (next: Partial<Look>) => {
    clearTimeout(settle.current);
    setPast((list) => [...list, look].slice(-MEMORY));
    show({ ...look, ...next });
  };

  const roll = async (theme: Theme) => {
    last.current = theme.id;
    const turn = ++turns.current;
    // A slow connection gets its set anyway, only with emptier reels.
    await Promise.race([
      loadReels(),
      new Promise((resolve) => setTimeout(resolve, 900)),
    ]);
    if (turn !== turns.current) return;
    let next = deal(theme, ids, mix, locked);
    for (let i = 0; i < 6 && same(next, mix); i++)
      next = deal(theme, ids, mix, locked);
    const roles = ROLE_IDS.filter((id) => !locked.includes(id));
    change({ mix: next, name: theme.name, ground: theme.ground });
    setDrawer(false);
    setNote("");
    setSpin({ id: turn, from: mix, roles });
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    settle.current = setTimeout(
      () => setNote(roles.length ? theme.about : "You kept all of them."),
      still ? 0 : spinTime(roles.length - 1)
    );
  };
  const shuffle = () => {
    const others = THEMES.filter(({ id }) => id !== last.current);
    void roll(others[Math.floor(Math.random() * others.length)]);
  };

  const open = (next: Role) => {
    setRole(next);
    setDrawer(true);
    // The drawer covers the bottom of a small screen, so step out from under it.
    if (matchMedia("(max-width: 1023px)").matches)
      requestAnimationFrame(() =>
        document
          .getElementById(`mix-${next}`)
          ?.scrollIntoView({ block: "nearest" })
      );
  };
  const close = () => {
    setDrawer(false);
    document.getElementById(`mix-${role}`)?.focus({ preventScroll: true });
  };
  const lock = (which: Role) => {
    const group = withFriends(which);
    setLocked((list) =>
      list.includes(which)
        ? list.filter((id) => !group.includes(id))
        : [...new Set([...list, ...group])]
    );
  };
  const pick = (id: string) =>
    change({
      mix: {
        ...mix,
        ...Object.fromEntries(withFriends(role).map((each) => [each, id])),
      },
    });
  const undo = () => {
    const before = past.at(-1);
    if (!before) return;
    clearTimeout(settle.current);
    turns.current++;
    setSpin(null);
    setPast(past.slice(0, -1));
    show(before);
    setNote("Back to the one before.");
  };

  const used = [...new Set(Object.values(mix))];
  const css = [
    ...used.map((id) => `@import url("${SITE.url}/packs/${id}/vars.css");`),
    "",
    packRules((each) => `var(--${mix[each]}-${each})`),
  ].join("\n");
  const title = plain(name);
  const ink = DARK_GROUNDS.includes(ground) ? "text-white" : "text-black";
  const copy =
    "h-12 border-2 border-foreground/25 text-xs font-black uppercase tracking-[0.14em] text-foreground hover:border-foreground hover:text-foreground";

  return (
    <>
      {ready.map((id) => (
        <link key={id} rel="stylesheet" href={`/packs/${id}/vars.css`} />
      ))}
      <div className="px-4">
        <div className="grid border border-border lg:h-[calc(100svh-10.5rem)] lg:min-h-[40rem] lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[minmax(0,1fr)_auto]">
          <div
            className={cn(
              "flex min-h-0 min-w-0 flex-col transition-colors duration-500",
              ink
            )}
            style={{ background: GROUNDS[ground] }}
          >
            <div className="flex flex-wrap items-stretch bg-black text-white">
              <button
                type="button"
                onClick={shuffle}
                onPointerEnter={() => void loadReels()}
                onFocus={() => void loadReels()}
                className="display flex h-16 items-center justify-center gap-3 bg-[#ff5436] px-7 text-2xl text-black transition-colors hover:bg-[#ff7a62] focus-visible:outline-offset-[-5px] focus-visible:outline-black max-sm:flex-1"
              >
                <Dices className="size-6" aria-hidden="true" />
                Shuffle
              </button>
              <button
                type="button"
                aria-label="Undo"
                title="Undo"
                disabled={!past.length}
                onClick={undo}
                className="flex w-16 items-center justify-center transition-colors hover:bg-white/15 focus-visible:outline-offset-[-5px] focus-visible:outline-white disabled:opacity-35"
              >
                <Undo2 className="size-5" aria-hidden="true" />
              </button>
              <p
                role="status"
                className="flex min-h-14 min-w-0 flex-1 items-center px-4 py-2 text-sm leading-snug max-sm:order-last max-sm:basis-full"
              >
                {note}
              </p>
            </div>
            <input
              aria-label="Name of your mix"
              value={name}
              maxLength={NAME_LENGTH}
              placeholder="Name it"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) =>
                show({ ...look, name: cleanName(event.target.value) })
              }
              className="display w-full bg-transparent px-4 pb-2 pt-5 text-[clamp(1.75rem,8.4vw,3.75rem)] leading-none placeholder:text-current placeholder:opacity-50 focus-visible:outline-offset-[-5px] focus-visible:outline-current lg:px-6 lg:text-[clamp(2.5rem,4.6vw,4.5rem)]"
            />
            <Stage
              mix={mix}
              ids={ids}
              open={role}
              locked={locked}
              spin={spin}
              onOpen={open}
              onLock={lock}
              onNear={need}
            />
          </div>
          <Picker
            role={role}
            packs={packs}
            value={mix[role]}
            shown={drawer}
            locked={locked.includes(role)}
            onPick={pick}
            onLock={() => lock(role)}
            onWhole={() =>
              change({
                mix: Object.fromEntries(
                  ROLE_IDS.map((each) => [
                    each,
                    locked.includes(each) ? mix[each] : mix[role],
                  ])
                ) as Mix,
              })
            }
            onNear={need}
            onClose={close}
          />
          <div className="flex flex-wrap items-start gap-2 border-t border-border p-3 lg:col-span-2">
            <fieldset className="flex">
              <legend className="sr-only">Ground</legend>
              {(
                ["lemon", "coral", "mint", "lilac", "bone", "plum"] as const
              ).map((each) => (
                <button
                  key={each}
                  type="button"
                  aria-label={`On ${each}`}
                  aria-pressed={ground === each}
                  onClick={() => setLook({ ...look, ground: each })}
                  className={cn(
                    "h-12 w-11 border-black",
                    ground === each && "border-4 shadow-[inset_0_0_0_2px_#fff]"
                  )}
                  style={{ background: GROUNDS[each] }}
                />
              ))}
            </fieldset>
            <div className="flex flex-wrap items-start gap-2 lg:ml-auto">
              <CopyButton
                text={`${SITE.url}/mix${mixQuery(mix, name)}`}
                label="Link"
                className={copy}
              />
              <CopyButton text={css} label="CSS" className={copy} />
              <WearButton
                item={{
                  kind: "mix",
                  id: encodeMix(mix),
                  name: name.trim() || "your mix",
                }}
                className="btn-line bg-transparent px-5 text-foreground hover:bg-transparent"
              />
              <DownloadPack
                file={`${title.toLowerCase().replaceAll(" ", "-")}-cursors`}
                name={title}
                art={Object.fromEntries(
                  ROLE_IDS.map((each) => [each, `${mix[each]}~${each}`])
                )}
              />
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby="rules" className="px-4 pt-16 md:pt-24">
        <h2 id="rules" className="display pb-6 text-4xl md:text-6xl">
          Or shuffle with taste
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3">
          {THEMES.map((theme, i) => (
            <button
              key={theme.id}
              type="button"
              onPointerEnter={() => void loadReels()}
              onFocus={() => void loadReels()}
              onClick={() => {
                void roll(theme);
                window.scrollTo({ top: 0 });
              }}
              className={cn(
                "group flex min-w-0 flex-col gap-5 p-5 text-left focus-visible:z-10 focus-visible:outline-offset-[-6px] focus-visible:outline-current md:p-7",
                DARK_GROUNDS.includes(theme.ground)
                  ? "text-white"
                  : "text-black"
              )}
              style={{ background: GROUNDS[theme.ground] }}
            >
              <span className="flex w-full" aria-hidden="true">
                {sample(theme, i).map((art, at) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={art}
                    src={`/art/${art}.svg`}
                    alt=""
                    loading="lazy"
                    className="aspect-square min-w-0 flex-1 p-1 transition-transform duration-200 ease-out motion-safe:group-hover:-translate-y-2"
                    style={{ transitionDelay: `${at * 45}ms` }}
                  />
                ))}
              </span>
              <span>
                <span className="display block text-2xl lg:text-4xl">
                  {theme.name}
                </span>
                <span className="block max-w-[38ch] pt-2 text-sm leading-snug">
                  {theme.about}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <Trial mix={mix} packNames={names} />
    </>
  );
}

/** Four drawings that give a rule away. */
function sample({ packs, odd }: Theme, i: number) {
  const roles: Role[] = ["arrow", "hand", "wait", "grab"];
  if (odd)
    return roles.map(
      (role) => `${role === "wait" ? "deli" : "gallery"}~${role}`
    );
  const from = packs ?? ["matchstick", "orbit", "tentacle", "papercut"];
  return roles.map((role, at) => `${from[(at + i) % from.length]}~${role}`);
}
