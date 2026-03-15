import {
  FrontendRenderer,
  FrontendRendererArgs,
} from "@streamlit/component-v2-lib";
import { StrictMode } from "react";
import { createRoot, Root } from "react-dom/client";

import JpCalendarComponent, {
  JpCalendarDataShape,
  JpCalendarStateShape,
} from "./JpCalendarComponent";

// 複数インスタンスに対応するため WeakMap で React ルートを管理
const reactRoots: WeakMap<FrontendRendererArgs["parentElement"], Root> =
  new WeakMap();

const JpCalendarRoot: FrontendRenderer<
  JpCalendarStateShape,
  JpCalendarDataShape
> = (args) => {
  const { data, parentElement, setStateValue } = args;

  const rootElement = parentElement.querySelector(".react-root");

  if (!rootElement) {
    throw new Error("Unexpected: React root element not found");
  }

  let reactRoot = reactRoots.get(parentElement);
  if (!reactRoot) {
    reactRoot = createRoot(rootElement);
    reactRoots.set(parentElement, reactRoot);
  }

  const { label, value, min_date, max_date } = data;

  reactRoot.render(
    <StrictMode>
      <JpCalendarComponent
        setStateValue={setStateValue}
        label={label}
        value={value}
        min_date={min_date}
        max_date={max_date}
      />
    </StrictMode>,
  );

  return () => {
    const reactRoot = reactRoots.get(parentElement);
    if (reactRoot) {
      reactRoot.unmount();
      reactRoots.delete(parentElement);
    }
  };
};

export default JpCalendarRoot;
