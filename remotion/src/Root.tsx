import React from "react";
import { Composition } from "remotion";
import { RecklessShort, RECKLESS_FRAMES } from "./videos/reckless/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="RecklessShort" component={RecklessShort} durationInFrames={RECKLESS_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
