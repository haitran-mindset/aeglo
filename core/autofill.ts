import type { AutofillMapping } from "./schema";
export type FillPayload = {
  mode: "login" | "otp" | "generated" | "fields" | "preview";
  mapping?: AutofillMapping;
  inlineContext?: string;
  disabledLoginFields?: ("username" | "password")[];
  username?: string;
  password?: string;
  otp?: string;
  fields?: Record<string, string>;
  customFields?: {
    name: string;
    value: string;
    token?: string;
    mapping?: { origin: string; by: "name" | "id"; value: string };
  }[];
};
// Self-contained: Chrome serializes this function into the isolated main frame.
export function fillDocument(
  origin: string,
  expectedUrl: string,
  payload: FillPayload,
): number | { error: string } {
  if (
    window.top !== window ||
    location.protocol !== "https:" ||
    location.origin !== origin ||
    location.href !== expectedUrl
  )
    return 0;
  const inputs: HTMLInputElement[] = [];
  const roots: (Document | ShadowRoot)[] = [document];
  let scanned = 0,
    truncated = false;
  for (
    ;
    scanned < roots.length && scanned < 50 && inputs.length < 2000;
    scanned++
  ) {
    const root = roots[scanned]!;
    const rootInputs = Array.from(
      root.querySelectorAll<HTMLInputElement>("input"),
    );
    if (rootInputs.length > 2000 - inputs.length) truncated = true;
    inputs.push(...rootInputs.slice(0, 2000 - inputs.length));
    const elements = Array.from(root.querySelectorAll("*"));
    if (elements.length > 10000) truncated = true;
    for (const element of elements.slice(0, 10000))
      if (element.shadowRoot) {
        if (roots.length < 50) roots.push(element.shadowRoot);
        else truncated = true;
      }
  }
  if (scanned < roots.length) truncated = true;
  let visible = inputs.filter((el) => {
    const r = el.getBoundingClientRect();
    if (
      el.disabled ||
      el.readOnly ||
      el.type === "hidden" ||
      r.width <= 5 ||
      r.height <= 5 ||
      r.right <= 0 ||
      r.bottom <= 0 ||
      r.left >= innerWidth ||
      r.top >= innerHeight
    )
      return false;
    let parent: Element | null = el;
    for (let depth = 0; parent && depth < 100; depth++) {
      const style = getComputedStyle(parent);
      if (
        style.visibility !== "visible" ||
        style.display === "none" ||
        Number(style.opacity) <= 0.01 ||
        parent.hasAttribute("hidden") ||
        parent.hasAttribute("inert")
      )
        return false;
      const root = parent.getRootNode();
      parent =
        parent.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    }
    return parent === null;
  });
  if (payload.inlineContext) {
    const anchor = (
      globalThis as typeof globalThis & {
        __aegloInline?: {
          input: HTMLInputElement;
          host: HTMLDivElement;
          frame: HTMLIFrameElement;
          context: string;
        };
      }
    ).__aegloInline;
    if (
      !anchor ||
      anchor.context !== payload.inlineContext ||
      !anchor.input.isConnected ||
      !anchor.input.form ||
      !visible.includes(anchor.input) ||
      !anchor.host.isConnected ||
      !anchor.frame.isConnected
    )
      return {
        error:
          "The focused login field or menu changed. Reopen Aeglo on this form.",
      };
    for (const element of [anchor.host, anchor.frame]) {
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility !== "visible" ||
        Number(style.opacity) < 0.99
      )
        return { error: "Autofill menu is not visible." };
    }
    const rect = anchor.frame.getBoundingClientRect();
    if (
      rect.width < 250 ||
      rect.height < 100 ||
      rect.top < 0 ||
      rect.left < 0 ||
      rect.right > innerWidth ||
      rect.bottom > innerHeight ||
      document.elementFromPoint(rect.left + rect.width / 2, rect.top + 20) !==
        anchor.host
    )
      return { error: "Autofill menu is obscured. Reopen it and retry." };
    visible = visible.filter(
      (input) =>
        input.form === anchor.input.form &&
        input.getRootNode() === anchor.input.getRootNode(),
    );
    if (truncated)
      return { error: "Page is too complex for safe inline autofill." };
  }
  const mapping = payload.mapping;
  let mappedUser: HTMLInputElement | undefined,
    mappedPass: HTMLInputElement | undefined;
  if (mapping && (payload.mode === "login" || payload.mode === "preview")) {
    if (truncated)
      return { error: "Page is too complex to safely resolve this mapping." };
    if (mapping.origin !== origin)
      return { error: "Mapping belongs to another website." };
    for (const role of ["username", "password"] as const) {
      const rule = mapping[role];
      if (!rule || payload.disabledLoginFields?.includes(role)) continue;
      const candidates = visible.filter(
        (input) => input.getAttribute(rule.by) === rule.value,
      );
      const input = candidates[0];
      if (candidates.length !== 1 || !input)
        return {
          error: `Mapped ${role} input is missing, hidden or ambiguous. Update the field’s Name or ID in Aeglo.`,
        };
      if (role === "username" && !["text", "email", "tel"].includes(input.type))
        return {
          error: "Mapped username must be a text, email or telephone input.",
        };
      if (
        role === "password" &&
        (input.type !== "password" || input.autocomplete === "new-password")
      )
        return { error: "Mapped password must be a login password input." };
      if (role === "username") mappedUser = input;
      else mappedPass = input;
    }
    if (
      mappedUser &&
      mappedPass &&
      (mappedUser.form !== mappedPass.form ||
        mappedUser.getRootNode() !== mappedPass.getRootNode())
    )
      return {
        error: "Mapped inputs must belong to the same form and document root.",
      };
  }
  if (payload.mode === "preview") {
    const targets = [mappedUser, mappedPass].filter(
      (input): input is HTMLInputElement => !!input,
    );
    if (!targets.length)
      return { error: "Configure at least one input before testing." };
    for (const input of targets) {
      for (const animation of input.getAnimations())
        if (animation.id === "aeglo-mapping-preview") animation.cancel();
      const animation = input.animate(
        [
          { outline: "3px solid #d3a125", outlineOffset: "3px" },
          { outline: "3px solid #d3a125", outlineOffset: "3px" },
        ],
        { duration: 2500 },
      );
      animation.id = "aeglo-mapping-preview";
    }
    return targets.length;
  }
  const set = (el: HTMLInputElement, value: string) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  };
  if (payload.mode === "generated") {
    const fields = visible.filter(
      (i) => i.type === "password" && i.autocomplete === "new-password",
    );
    if (
      !fields.length ||
      fields.length > 2 ||
      fields.some(
        (field) =>
          field.form !== fields[0]!.form ||
          field.getRootNode() !== fields[0]!.getRootNode(),
      )
    )
      return 0;
    for (const field of fields) set(field, payload.password ?? "");
    return fields.length;
  }
  if (payload.mode === "otp") {
    const fields = visible.filter((i) => i.autocomplete === "one-time-code");
    if (fields.length !== 1) return 0;
    set(fields[0]!, payload.otp ?? "");
    return 1;
  }
  const customTargets: { input: HTMLInputElement; value: string }[] = [];
  for (const field of payload.customFields ?? []) {
    if (!field.value) continue;
    if (truncated)
      return { error: "Page is too complex to safely match custom fields." };
    if (field.mapping && field.mapping.origin !== origin)
      return { error: "Custom field mapping belongs to another website." };
    const candidates = visible.filter(
      (input) =>
        [
          "text",
          "email",
          "tel",
          "url",
          "number",
          "date",
          "month",
          "password",
        ].includes(input.type) &&
        (field.mapping
          ? input.getAttribute(field.mapping.by) === field.mapping.value
          : input.autocomplete.split(" ").at(-1) ===
              (field.token ?? field.name.toLowerCase()) ||
            input.name === field.name ||
            input.id === field.name),
    );
    if (field.mapping && candidates.length !== 1)
      return {
        error:
          "A custom field input is missing, hidden or ambiguous. Check its Name or ID.",
      };
    if (candidates.length !== 1) continue;
    const input = candidates[0]!;
    if (customTargets.some((target) => target.input === input))
      return { error: "Multiple custom fields target the same input." };
    customTargets.push({ input, value: field.value });
  }
  if (payload.mode === "fields") {
    const targets = [...customTargets];
    for (const [token, value] of Object.entries(payload.fields ?? {})) {
      const fields = visible.filter(
        (i) => i.autocomplete.split(" ").at(-1) === token,
      );
      if (fields.length === 1 && value) {
        if (targets.some((target) => target.input === fields[0]))
          return { error: "Multiple fields target the same input." };
        targets.push({ input: fields[0]!, value });
      }
    }
    for (const target of targets) set(target.input, target.value);
    return targets.length;
  }
  const passwords = visible.filter(
    (i) =>
      i.type === "password" &&
      !customTargets.some((target) => target.input === i) &&
      (!mappedUser ||
        (i.form === mappedUser.form &&
          i.getRootNode() === mappedUser.getRootNode())),
  );
  const current = passwords.filter(
    (i) => i.autocomplete === "current-password",
  );
  const pass = payload.disabledLoginFields?.includes("password")
    ? undefined
    : (mappedPass ??
      (current.length === 1
        ? current[0]
        : passwords.length === 1 &&
            passwords[0]!.autocomplete !== "new-password"
          ? passwords[0]
          : undefined));
  const users = visible.filter(
    (i) =>
      ["text", "email"].includes(i.type) &&
      !customTargets.some((target) => target.input === i) &&
      (i.autocomplete === "username" ||
        i.type === "email" ||
        /user|email|login/i.test(i.name + i.id)) &&
      (!pass?.form || i.form === pass.form),
  );
  const user = payload.disabledLoginFields?.includes("username")
    ? undefined
    : (mappedUser ??
      users.find((i) => i.autocomplete === "username") ??
      (users.length === 1 ? users[0] : undefined));
  if (
    mapping &&
    user &&
    pass &&
    (user.form !== pass.form || user.getRootNode() !== pass.getRootNode())
  )
    return {
      error: "Mapped and detected inputs do not belong to the same form.",
    };
  const anchor = user ?? pass ?? customTargets[0]?.input;
  if (
    customTargets.some(
      (target) =>
        target.input === user ||
        target.input === pass ||
        (anchor &&
          (target.input.form !== anchor.form ||
            target.input.getRootNode() !== anchor.getRootNode())),
    )
  )
    return {
      error:
        "Custom fields must target distinct inputs in the same login form.",
    };
  const fillUser = !!user && !payload.disabledLoginFields?.includes("username");
  const fillPass = !!pass && !payload.disabledLoginFields?.includes("password");
  if (
    !pass &&
    passwords.length > 0 &&
    !payload.disabledLoginFields?.includes("password")
  )
    return 0;
  let count = 0;
  if (fillUser) {
    set(user!, payload.username ?? "");
    count++;
  }
  if (fillPass) {
    set(pass!, payload.password ?? "");
    count++;
  }
  for (const target of customTargets) {
    set(target.input, target.value);
    count++;
  }
  return count;
}
