// The gold words for the picture at the top. Short on purpose: about 45 letters is two or three lines on a phone. "words = meaning" puts the
// meaning underneath, smaller. Add, change or take out any line here.
import type { Light } from '../core/types.ts';
import { TRIPS } from '../core/scene.ts';

const lines = (text: string) => text.trim().split('\n');
export const TIMES: Record<Light, string[]> = {
  dawn: lines(`
A fresh page, just for today
Good morning to the good things
The day starts soft
First light, first smile
Begin gently`),
  day: lines(`
Small joys, all day long
Right here is a good place to be
You're doing better than you think
One nice thing at a time
慢慢来 = Take it slowly, there's time`),
  dusk: lines(`
The day did enough, and so did you
Golden hour is for the two of you
Home is the best part
Let the evening be easy
知足常乐 = Happy with what we have`),
  night: lines(`
Rest easy, the stars are on
Tomorrow can wait its turn
Sleep well, dream big
The moon has the night shift
Quiet is a kind of kindness`),
};
export const LOOKS: Record<string, string[]> = {
  [TRIPS]: lines(`
The best souvenir is us
Anywhere, as long as it's together
Collect sunsets, not things
Next stop: somewhere lovely
Good views, better company`),
  meadow: lines(`
Courage grows in quiet places
Every hero needs a rest
Small steps, great quests
Follow the light through the trees
It's braver with two`),
  village: lines(`
There's always room by the fire
Little by little, a village grows
Good friends, big and small
Plant something kind today
Many paws make light work`),
  garden: lines(`
Bloom at your own pace
Tea first, then the world
Good things are growing
Stay a while by the water
Soft days count too`),
  hearth: lines(`
Piece by piece, it comes together
Slow mornings, warm hands
Rest is part of the day
There's a light on for you
Find the corners first`),
  cove: lines(`
Siga, siga = Slowly, slowly
Let the tide do the rushing
Salt air, light heart
Clear water, clear mind
Drift a little`),
  crystal: lines(`
Light finds its way through
Every journey needs a friend
Adventure, then supper
The best party is a party of two
Further on, something wonderful`),
  rainbow: lines(`
After the rain, colour
Look up, the sky's showing off
Somewhere soft to land
Head in the clouds is fine
Bright days find their way back`),
  storybook: lines(`
Once upon a lovely day
Every good story has two
Turn the page when you're ready
This is one of the good chapters`),
  harbour: lines(`
Safe harbour, whatever the weather
Fair winds and full mugs
Home is where you drop anchor
The tide always turns`),
};
