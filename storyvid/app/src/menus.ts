// Menus from SPEC/03-episode-schema.md v0.1 (+ SFX names from SPEC/02-style-guide.md)
const m = <T extends string>(s: string) => s.trim().split(/[\s,]+/) as [T, ...T[]];
export const SPECIES = m("cat dog bunny bear fox pig rat");
export const COLORS = m(`cream snow_white sunset_orange honey_yellow leaf_green mint sky_blue ocean_blue
  lavender grape_purple bubblegum_pink rose_red cocoa_brown caramel charcoal silver`);
export const ACCESSORIES = {
  head: m("bow_red bow_blue top_hat baker_hat sun_hat crown flower_crown bandana headphones"),
  face: m("glasses_round glasses_sun mustache eyepatch"),
  neck: m("scarf_red scarf_blue bowtie necklace"),
  body: m("apron cape sweater raincoat"),
  back: m("backpack wings cape_flow"),
};
export const BACKDROPS = m(`street bakery_inside cafe_inside shop_inside home_living home_bedroom
  park pond forest_path beach rooftop market burrow_village`);
export const TIME_OF_DAY = m("day sunset night rainy");
export const SLOTS = m("far_left left center_left center center_right right far_right");
export const EXPRESSIONS = m(`neutral happy laugh excited sad cry angry scared surprised shy smug
  sleepy confused love mischievous determined`);
export const ENTER = m("none pop_in hop_in_left hop_in_right walk_in_left walk_in_right drop_in peek_up fade_in");
export const ACTIONS = m(`idle bounce hop jump spin nod shake_head wave point shiver tremble dance fall_over
  faint run_across_left run_across_right walk_out_left walk_out_right vanish_poof look_left look_right lean_in back_away`);
export const EMOTES = m(`exclaim question heart sweat_drop anger_mark sparkle zzz idea_bulb music_note dots
  star_eyes skull_dramatic`);
export const PROPS = m(`pie cake bread cookie key letter map gift_box balloon umbrella flower coin gem phone
  flashlight basket trophy sign_question`);
export const PROP_ENTER = m("none pop_in drop_in slide_in_left slide_in_right fade_in");
export const CAMERA_MOVES = m(`static slow_zoom_in slow_zoom_out punch_in punch_out pan_left pan_right pan_up pan_down
  shake_small shake_big whip_left whip_right follow dutch_tilt push_to_face`);
export const SCREEN_EFFECTS = m(`vignette flash_white flash_red desaturate memory_sepia night_tint sunset_tint rain snow
  sparkles confetti hearts_float speed_lines shock_lines dizzy_swirl spotlight letterbox`);
export const TRANSITIONS = m(`cut pop_wipe slide_left slide_right slide_up whip_pan zoom_through fade_black
  fade_white star_wipe flip_card time_skip`);
export const SFX = m(`pop boing whoosh_short whoosh_long ding sparkle magic_chime thud squeak gasp
  record_scratch tada fail_trombone giggle_tinkle sneak_step door_open door_knock bell_shop cash_register
  splash crunch munch sizzle bubble wind rain_loop footstep_soft hop slip crash_small crash_big drum_roll
  cymbal_hit heartbeat alarm_ring camera_click zip plop boom_soft buzz_wrong ding_right
  sting_reveal sting_fail_funny sting_cliffhanger sting_endcard`);
export const MUSIC = m(`home_cozy street_bouncy shop_quirky adventure_map sneaky_tension sad_soft triumph
  cliffhanger_drone silence`);
export const CAPTION_STYLES = m("bouncy_pop highlight_word karaoke_color");
export const EMPHASIS_STYLES = m("red_big yellow_big shake_word wobble");
export const TEXT_STYLES = m("title aside sfx_comic chapter");
export const MOVE_HOW = m("walk run hop sneak"); // SPEC/03 E: how a character travels in a move event
// Light cheats a viewer understands (SPEC/03 F "conventions"): pick_up, put_down, give, reveal. A reveal's `from` = what the item comes out of.
export const REVEAL_FROM = m("bag pocket");
// Sudden (magical) appearances/disappearances are explicit entrances/exits with a visible effect, not a validator bypass.
export const MAGIC_IN = m("poof drop dig");        // enter event `from`: smoke puff / falls from above / pops out of the ground, at the `to` spot
export const MAGIC_OUT = m("poof zoom_up dig");    // move event `to`: smoke puff / shoots up out of frame / burrows into the ground, where they stand
