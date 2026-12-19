import { Composition, Still, registerRoot } from "remotion";
import { Episode, type Props } from "./Episode";
import { ContactSheet, sheetDefaults, sheetSize } from "./ContactSheet";
import { timelineOf, FPS } from "./timing";

const Root = () => (
  <>
    <Composition id="Episode" component={Episode} width={1080} height={1920} fps={FPS} durationInFrames={1}
      defaultProps={{} as Props}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(timelineOf(props.episode, props.audio, props.clips).total * FPS) })} />
    <Still id="ContactSheet" component={ContactSheet} {...sheetSize()} defaultProps={sheetDefaults} />
  </>
);
registerRoot(Root);
