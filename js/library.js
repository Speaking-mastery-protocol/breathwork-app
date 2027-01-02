/***** The suggested breathworks, sorted by type. Written by hand; nothing here is saved or changed by the app.
One line each:  Name | steps | length | level | what it is and how to do it
  steps:  i4 = breathe in 4 seconds, t1 = top-off breath, h7 = hold, o8 = breathe out. A cue can follow a colon: i4:left nostril
  length: 20 = 20 breath cycles. 30x3 = 3 rounds of 30. "r15" = hold 15 seconds with empty lungs after each round.
          "/" = between rounds: n30 = breathe normally 30 seconds, i3, o3, f15 = hold full, e15 = hold empty
  level:  1 easy, 2 medium, 3 advanced
The name makes the id that saved sessions point to, so do not change a name once it is live. tests/library.test.js checks
every line: real steps, a sensible length, safe limits, and that no two are the same pattern. *****/
(function (root) {
const TYPES = [
['relax', 'Relaxation', 'Slow down and let go', `
Long Breath Out | i4,o6 | 30 | 1 | The simplest way to slow down: make each breath out longer than the breath in. Breathe through your nose if you can.
Two to One | i4,o8 | 25 | 2 | The breath out takes twice as long as the breath in. Let the air leave slowly and evenly, without pushing.
Soft Belly Breathing | i4:belly rises,o5:belly falls | 33 | 1 | Diaphragm breathing. Rest a hand on your belly and feel it rise and fall while your chest stays quiet.
Three-Part Breath | i2:belly,i2:ribs,i2:chest,o7 | 23 | 1 | Dirga breathing from yoga. Fill your belly, then your ribs, then your upper chest, and let it all go in one breath.
Three-Part Release | i5,o3:chest,o3:ribs,o3:belly | 21 | 2 | Fill up in one breath, then empty from top to bottom: first the chest, then the ribs, then the belly.
Pause at the Bottom | i4,o6,h2 | 25 | 1 | Rest for a moment after each breath out, before the next breath comes by itself.
Pause at the Top | i4,h2,o7 | 23 | 1 | A short, soft hold before a long breath out. Keep your throat and shoulders loose while you hold.
Ocean Breath | i5:soft ocean sound,o6:soft ocean sound | 27 | 2 | Ujjayi breathing. Narrow the back of your throat a little so the air sounds like waves, in and out through your nose.
Relaxing Triangle | i4,h4,o8 | 19 | 2 | One part in, one part hold, two parts out. Let the breath out soften your whole body.
Growing Waves | i3,o4,i4,o6,i5,o8 | 10 | 2 | Three waves, each one bigger and slower than the last. Then you start again with a small one.
Body Scan Breath | i4:feel your feet,o6:feet go soft,i4:feel your belly,o6:belly goes soft,i4:feel your shoulders,o6:shoulders drop,i4:feel your face,o6:face goes soft | 8 | 1 | Move your attention from your feet to your face and relax one part with each breath out.
Sink Into the Chair | i4,o3:let your arms drop,o3:let your legs drop | 30 | 1 | One breath out in two parts. Let your arms get heavy first, then your legs.
Breathe and Unclench | i3:tighten your fists,h3:stay tight,o7:let everything go | 23 | 1 | Progressive muscle relaxation with the breath. Tighten on the way in, hold, and release on the way out.
`],
['stress', 'Stress release', 'Put down a heavy day', `
Cyclic Sighing | i3,t1,o7 | 27 | 1 | Two breaths in through the nose, then one long breath out through the mouth. In a 2023 Stanford study, a month of 5 minutes a day lifted mood more than mindfulness meditation did.
Square Breathing | i4,h4,o4,h4 | 19 | 1 | Also called box breathing. Four equal sides: in, hold, out, hold. Picture yourself drawing the square.
Sigh It Out | i4,o6:sigh out loud | 30 | 1 | Let the breath out be a real sigh, with sound. Nobody has to hear it.
Shoulder Drop | i3:lift your shoulders,h1,o5:drop your shoulders | 33 | 1 | Lift your shoulders to your ears while you breathe in, then let them fall as you breathe out.
Pressure Valve | i4,h2,o2:through your lips,h1,o2:through your lips,h1,o3:through your lips | 20 | 2 | Let the pressure out in three short puffs, like air leaving a valve.
Four Six Two | i4,h1,o6,h2 | 23 | 1 | A long breath out with two small rests. Easy to keep going when your head is full.
Jaw and Breath | i4:through your nose,o7:jaw loose | 27 | 1 | Many people hold stress in the jaw. Let your mouth fall open a little on every breath out.
Shake and Breathe | i2:shake your hands,o2:shake your hands,i2:shake your arms,o2:shake your arms,i4:stand still,o8:stand still | 15 | 1 | Shake out your hands and arms for two breaths, then stand still for one long breath.
Count Down the Day | i4,o4,i4,o5,i4,o6,i4,o7,i4,o8 | 6 | 1 | The breath in stays the same. Each breath out gets one second longer, then you start over.
Push the Wall Away | i3:arms in,o6:push away slowly | 33 | 1 | Bring your hands to your chest as you breathe in. Push an imaginary wall away as you breathe out.
Empty the Bucket | i4,o6,h1,o2:squeeze out the rest | 23 | 2 | After a long breath out, pause and let out the last bit of air. The next breath in comes by itself.
Evening Off Switch | i4,h2,o8,h2 | 19 | 2 | A slow pattern to mark the end of your working day. Put your phone down after you press start.
`],
['calm', 'Calm your nerves', 'When you feel tense or anxious', `
Out Longer Than In | i3,o5 | 38 | 1 | Short enough to follow when you feel tense. All that matters is that the breath out is longer.
Trace the Rectangle | i4:trace the short side,o6:trace the long side | 30 | 1 | Find a phone, a book or a window. Follow a short side with your eyes as you breathe in, and a long side as you breathe out.
Finger Breathing | i3:up your thumb,o4:down,i3:up the next finger,o4:down,i3:up the middle finger,o4:down,i3:up the next finger,o4:down,i3:up your little finger,o4:down | 8 | 1 | Trace your open hand with a finger of your other hand. Up on the breath in, down on the breath out.
Five Senses | i4:see something,o5,i4:touch something,o5,i4:hear something,o5,i4:smell something,o5,i4:notice a taste,o5 | 7 | 1 | The grounding exercise that goes through your five senses, with one slow breath for each.
Smell the Flower | i3:smell the flower,h1,o5:blow out the candle | 33 | 1 | Picture a flower for the breath in and a candle for the breath out. Good for children too.
Seven Eleven, Short | i4.5,o7 | 26 | 1 | The seven-eleven breath is a well-known exercise with 7 counts in and 11 counts out. This version uses quicker counts.
Hand on Heart | i5:hand on your heart,o7:feel the warmth | 25 | 1 | Put a hand on your chest. Breathe slowly into the place where your hand is.
Extended Square | i4,h4,o6,h2 | 19 | 2 | Box breathing with a longer breath out and a shorter pause when your lungs are empty.
Step by Step Down | i3,o3,i3,o4,i3,o5,i3,o6 | 10 | 1 | Starts at the speed you may be breathing now and slows you down one second at a time.
Name It and Breathe | i4:say what you feel,h2,o6:let it be there | 25 | 1 | Name the feeling in your mind as you breathe in: "this is worry". Breathe out without fighting it.
Feet on the Floor | i4:press your feet down,o4:release,i4:feel the ground,o7:let it carry you | 16 | 1 | Press your feet into the floor for one breath, then let the floor hold you for the next.
Before the Big Moment | i4,h1,t1,h1,o8 | 20 | 1 | A full breath with a small top-up, then a long breath out. Use it in the last minutes before something important.
`],
['sleep', 'Sleep', 'Wind down for the night', `
Four Seven Eight | i4,h7,o8 | 8 | 2 | The well-known 4-7-8 breath. In through the nose, out through the mouth with a soft "whoosh". Made for the moment you lie down.
Four Seven Eight, Gentle | i3,h4,o6 | 23 | 1 | A softer start if a 7-second hold feels too long. Breathe out as if you blow on hot tea.
Half Asleep | i4,o7,h2 | 35 | 1 | Lie down. Let the breath out get very quiet, and wait a moment before the next breath.
Heavy Body | i4,o8:arms are heavy,i4,o8:legs are heavy,i4,o8:eyes are heavy | 13 | 1 | Lie on your back. With each breath out, one part of your body sinks into the mattress.
Left Nostril Night Breath | i4:left nostril,o8:left nostril | 30 | 1 | Close your right nostril with your thumb. Yoga uses breathing through the left side to cool down and prepare for the night.
Moonrise | i4:left nostril,o6:right nostril | 36 | 1 | Chandra bhedana, the moon breath from yoga. In on the left, out on the right.
Slow Tide | i6,o8,h1 | 32 | 2 | Four breaths a minute. Only for when slow breathing already feels easy.
Night Steps | i4,o4,i4,o6,i5,o7,i5,o9 | 11 | 2 | Each breath takes a little longer, like walking down the stairs into sleep.
Back to Sleep | i3,o6,h3 | 30 | 1 | For when you wake up at night. Keep your eyes closed and let the voice guide you.
Warm Blanket | i5:warmth comes in,h2,o8:warmth spreads | 24 | 1 | Imagine warm air filling you, then spreading to your hands and feet.
Night Humming | i4,o8:hum softly | 30 | 1 | A very soft hum on each breath out. Feel it in your face and your chest.
Count the Sheep | i4,h2,o6,h4 | 23 | 2 | Long rests when your lungs are empty. Count one sheep for every breath.
Sleepy Sigh | i3,t1,h1,o9 | 26 | 1 | A double breath in and a very long breath out. Let the sigh get quieter every time.
`],
['energy', 'Energy boost', 'Wake up your body', `
Power Breathing | i2,o1.5 | 30x3 r15 | 3 | Three rounds of 30 deep breaths, each followed by 15 seconds with empty lungs. Breathe in fully and let the air fall out.
Power Breathing with Recovery Breath | i1.5,o1.5 | 30x3 / e30,i3,f15,o3 | 3 | Deep, quick breaths, then a hold with empty lungs, then one big recovery breath that you hold for 15 seconds.
Power Breathing, First Time | i2,o2.5 | 20x2 / n30 | 2 | A gentle first try: two short rounds of deep breaths with a break and no long hold.
Skull Shining Breath | i0.5:by itself,o0.5:pump your belly | 30x2 / n60 | 2 | Kapalabhati from yoga. Short, active breaths out through the nose; the breath in comes by itself.
Bellows Breath | i1:strong,o1:strong | 15x3 / n30 | 3 | Bhastrika from yoga. Breathe in and out through your nose with the same force, like a bellows. Your belly does the work.
Bellows and Hold | i1:strong,o1:strong | 10x3 / i4,f10,o6,n20 | 3 | Ten bellows breaths, one full breath that you hold, then a slow breath out and a rest.
Breath of Joy | i1:arms forward,i1:arms wide,i1:arms up,o2:fold and let go | 9x3 / n30 | 2 | Three sips of air while you swing your arms, then fold forward with a loud "ha". Stand with soft knees.
Four Sniffs | i0.5,i0.5,i0.5,i0.5,o0.5,o0.5,o0.5,o0.5 | 30x2 / n30 | 2 | Four short sniffs in, four short puffs out. A kundalini yoga classic that wakes you up quickly.
Coffee Breath | i3,h1,o2 | 40 | 1 | A longer breath in and a quick breath out. It wakes you up without fast breathing.
Sun Breath | i4:right nostril,h2,o4:left nostril | 30 | 2 | Surya bhedana. In on the right, out on the left. In yoga this is the warming, energizing side.
Stairs Up | i4,o4,i3,o3,i2,o2,i2,o2 | 12 | 2 | You start slowly and speed up, so your energy builds step by step.
Ha Breath | i2:reach up,h1,o1:loud "ha" | 20x3 / n20 | 2 | Reach up as you breathe in. Drop your arms and let out a loud "ha".
`],
['focus', 'Focus', 'Clear your head and concentrate', `
Box Breathing, Five | i5,h5,o5,h5:eyes on one point | 15 | 2 | A slower box. Keep your eyes on one point each time your lungs are empty.
Triangle Focus | i4,h4,o4 | 25 | 1 | Three equal sides without a pause at the bottom. Easier than box breathing, and it still keeps your mind busy.
Upside-Down Triangle | i4,o4,h4 | 25 | 2 | The pause comes after the breath out. It asks for a little more attention.
Before You Start Working | i4,o4,i4,h2,o4,i4,h4,o4 | 10 | 1 | The hold grows with every breath, so your mind has to stay with the count.
Counted Breaths | i3:one,o3,i3:two,o3,i3:three,o3,i3:four,o3,i3:five,o3 | 10 | 1 | A classic attention exercise: count to five breaths, then start again. Lost the count? Start at one.
Alternate Nostril Focus | i4:left nostril,o4:right nostril,i4:right nostril,o4:left nostril | 19 | 1 | Nadi shodhana in its simplest form. Switching sides gives your hands and your mind one job.
Sharp Eyes | i4:look at one point,h4:keep looking,o6:soften your eyes | 21 | 1 | Look at one small point while you breathe in and hold. Let your view go wide as you breathe out.
Six by Six, Hold Three | i6,h3,o6,h3 | 17 | 2 | Long, even breaths with holds half as long. Steady work for a calm, clear head.
Single Task | i5,h2,o5 | 25 | 1 | Even breaths with one short hold. Do this, then do one thing only.
Reset Between Meetings | i4,t1,o5,h2 | 15 | 1 | A double breath in to sit up straight, a breath out to let the last meeting go, and a pause before the next one.
Uneven Count | i4,h2,o5,h3 | 21 | 2 | Every part has a different length. You can only follow it if you are really here.
Morning Pages Breath | i3,h3,o3,h3,i5,h2,o7 | 12 | 2 | A small box, then one long breath. Good before you write, study or plan.
`],
['emotion', 'Emotional release', 'Make room for what you feel', `
Connected Breath | i3:mouth or nose,o3:let it fall | 60 | 2 | Conscious connected breathing: no pause between in and out. Breathe in with intent and let the breath out fall. Feelings may come up; that is fine.
Connected Breath, Slow | i4:no pause,o4:no pause | 60 | 1 | The gentlest way to try connected breathing. One breath rolls into the next, like a wheel.
Circular Waves | i2.5,i1.5:into your chest,o3:let it fall | 20x3 / n60 | 2 | Fill the belly, then the chest, and let go. One minute of normal breathing between rounds to feel what has changed.
Let the Tears Come | i3,t1,h1,o6:sigh or cry out | 27 | 1 | The body sighs like this after crying. Make any sound you need on the way out.
Lion's Breath | i4,h1,o3:tongue out, loud "ha" | 12x3 / n30 | 1 | Simhasana breathing from yoga. Open your mouth wide, stick out your tongue and roar. It feels silly, and that is part of it.
Anger Out | i2:make fists,h2:squeeze,o2:throw it away | 15x3 / n30 | 2 | Collect the anger in your fists, hold it, and throw it at the floor as you breathe out.
Heart Opener | i5:open your arms,h2,o7:hug yourself | 21 | 1 | Open your arms wide on the breath in. Wrap them around yourself on the breath out.
Breathe Into It | i5:find the tight spot,o5:make space there | 30 | 1 | Look for the place in your body where the feeling sits. Send each breath there, without trying to fix it.
Grief Breath | i4,h1,o5,h3 | 23 | 1 | Short hold, soft breath out, and a quiet moment before you breathe again. Take the time you need.
Sound It Out | i4,o6:say "aah",i4,o6:say "ooh",i4,o6:say "mmm" | 11 | 1 | Three sounds, three places: "aah" in the chest, "ooh" in the belly, "mmm" in the head.
Letting Go | i4:what do you carry?,h3,o8:put it down | 20 | 1 | Think of one thing you carry. Hold it for a moment, then put it down as you breathe out.
Forgive | i5:"I see it",o7:"I let it go" | 25 | 1 | Two short sentences to say in your mind. About someone else, or about yourself.
Connected Breath with Rest | i2.5:no pause,o2.5:no pause | 30x3 / i4,o6,e5,n60 | 3 | Three active rounds of connected breathing, each followed by one slow breath, a short stillness and a full minute of rest.
`],
['balance', 'Balance', 'Even, steady and centered', `
Coherent Breathing | i5.5,o5.5 | 27 | 1 | About five and a half breaths a minute, the same in and out. Research links this rhythm to a smooth, regular heart rhythm.
Coherence with Gratitude | i5:into your heart,o5:think of someone dear | 30 | 1 | Even breathing with your attention on your heart and on someone you are grateful for.
Equal Breath with Pauses | i5,h1,o5,h1 | 25 | 1 | The breath turns around softly at the top and the bottom.
Alternate Nostril, Long Breath Out | i4:left nostril,o8:right nostril,i4:right nostril,o8:left nostril | 13 | 2 | Nadi shodhana with a breath out that is twice as long. It balances left and right, and calms.
Resonance Ladder | i4,o4,i5,o5,i6,o6 | 10 | 2 | Three speeds. Notice which one feels most natural: that is close to your own best rhythm.
Earth and Sky | i5:up from the ground,o5:down from the sky | 30 | 1 | On the breath in, feel energy rise from your feet. On the breath out, let it come down through your head.
Left, Right, Center | i4:left nostril,o5:left nostril,i4:right nostril,o5:right nostril,i4:both sides,o5:both sides | 11 | 1 | One breath on the left, one on the right, one with both. Notice the difference.
Infinity Breath | i4:draw the left loop,o4:draw the right loop | 38 | 1 | Draw a slow, lying figure eight with a finger or your eyes. One loop in, one loop out.
Nearly Equal | i5,h2,o5,h2 | 21 | 2 | Long sides and short pauses, somewhere between coherent breathing and box breathing.
Balance on One Leg | i4:stand on your left leg,o4,i4,o4,i4:stand on your right leg,o4,i4,o4 | 9 | 2 | Two breaths on each leg. Stand near a wall if you need it.
Front and Back | i5:into your belly,o5,i5:into your back,o5 | 15 | 1 | One breath to the front of your body, one to the back. Put your hands there to feel it.
Midday Balance | i4,h2,o4,h2,i6,o6 | 13 | 1 | A small box and one long, even breath. Good for the middle of the day.
`],
['meditate', 'Meditation', 'Be here, breath by breath', `
Just Notice | i4:notice the air,o5:notice the air | 40 | 1 | Anapanasati, mindfulness of breathing. Feel the air at the tip of your nose, and come back to it each time your mind wanders.
The Space Between | i4,h2:notice the stillness,o6,h3:notice the stillness | 24 | 2 | Put your attention on the quiet moments between the breaths, instead of on the breaths.
Loving-Kindness Breath | i5:"may I be well",o6:"may you be well" | 27 | 1 | The metta meditation in one breath. A wish for yourself on the way in, and for someone else on the way out.
So Hum | i5:"so",o5:"hum" | 36 | 1 | A mantra that follows the sound of the breath: "so" on the way in, "hum" on the way out. It means "I am that".
Om Breathing | i4,o8:chant "om" | 25 | 1 | Udgita pranayama. Sing or whisper one long "om" on every breath out.
Open Sky | i5:sky,h1,o7:clouds pass | 23 | 1 | You are the sky, and your thoughts are clouds. Let each one pass on a breath out.
Zen Count | i3,o6:one,i3,o6:two,i3,o6:three,i3,o6:four,i3,o6:five | 9 | 2 | Susokukan, counting the breaths out. Zen students often start with this.
Breathing With All Beings | i4:take in what is heavy,h1,o6:send out what is light | 30 | 2 | Based on tonglen, a Tibetan practice of compassion. Breathe in what is hard, breathe out relief.
Walking Meditation | i4:four steps,o4:four steps,i4:four steps,o6:six steps | 20 | 1 | Walk slowly and let your steps count for you. The second breath out is two steps longer.
Inner Smile | i5:smile with your eyes,o7:let it sink down | 25 | 1 | A Taoist practice. Smile a little, and let that smile sink down to your heart and your belly.
Candle Gaze | i5:look at the flame,h3:do not blink,o7:close your eyes | 20 | 2 | Based on trataka. Look at a candle or one point as you breathe in, and see it with closed eyes as you breathe out.
Noting | i4:"in",h1,o5:"out",h1 | 30 | 1 | Say "in" and "out" in your mind. When a thought comes, note "thinking" and go back to the breath.
`],
['yoga', 'Yoga breathing', 'Classic pranayama', `
Equal Breath | i4:count to four,o4:count to four | 38 | 1 | Sama vritti, the first pranayama many people learn. In and out through your nose, both the same length.
Nadi Shodhana | i4:left nostril,h4,o4:right nostril,i4:right nostril,h4,o4:left nostril | 13 | 2 | Alternate nostril breathing with an equal hold. Close one side with your thumb and the other with your ring finger.
Nadi Shodhana, One Two Two | i4:left nostril,h8,o8:right nostril,i4:right nostril,h8,o8:left nostril | 8 | 3 | The next step after equal counts: the hold and the breath out are twice as long as the breath in.
Nadi Shodhana, One Four Two | i3:left nostril,h12,o6:right nostril,i3:right nostril,h12,o6:left nostril | 7 | 3 | The traditional 1:4:2 ratio. Only when you have practiced the shorter ones for some weeks.
Square Alternate Nostril | i4:left nostril,h4,o4:right nostril,h4,i4:right nostril,h4,o4:left nostril,h4 | 9 | 3 | Box breathing and alternate nostril breathing together.
Interrupted Breath In | i2,h1,i2,h1,i2,h1,o7 | 19 | 2 | Viloma, stage one. Breathe in with small stops, like climbing stairs, then let it all go.
Interrupted Breath Out | i6,h1,o2.5,h1,o2.5,h1,o2.5 | 18 | 2 | Viloma, stage two. Breathe in smoothly, then out with small stops. This is the calming one.
Interrupted Both Ways | i2,h1,i2,h1,i2,h2,o2,h1,o2,h1,o2,h2 | 15 | 3 | Viloma, stage three. Stairs up and stairs down.
Bee Breath | i4,o7:hum like a bee | 27 | 1 | Bhramari. Close your ears softly with your fingers and hum. You feel the sound in your whole head.
Ocean Breath with Hold | i5:ocean sound,h5,o8:ocean sound | 17 | 2 | Ujjayi with a full hold in the middle. Keep the sound soft and even to the end.
Uneven Breath | i3,h6,o6 | 20 | 2 | Visama vritti in the 1:2:2 ratio. The uneven count keeps you awake and present.
Left Side Breath | i5:left nostril,o5:left nostril | 30 | 1 | Chandra anuloma. Only the left side, which yoga sees as the cooling side.
Right Side Breath | i5:right nostril,o5:right nostril | 30 | 1 | Surya anuloma. Only the right side, which yoga sees as the warming side.
Wave Breath | i4:roll your hips forward,o4:round your back | 38 | 1 | The breath of cat and cow, on your hands and knees or on a chair. Let the breath lead the movement.
Full Pranayama Flow | i4,o4,i4,h4,o8,i4:left nostril,o8:right nostril,i4:right nostril,o8:left nostril | 6 | 2 | Equal breath, a long ratio breath and one round of alternate nostrils, in one flow.
Belly Lock Breath | i5,h3,o6,h6:pull your belly in | 15 | 3 | Breathing with uddiyana, the belly lock. Pull your belly in and up while your lungs are empty. Do this on an empty stomach.
`],
['qigong', 'Qigong and Tao', 'Soft breathing with movement', `
Smooth Belly Breath | i5:belly fills,h1,o6:belly empties,h1 | 23 | 1 | The basic breath of qigong. Breathe low in your belly, and keep it smooth and quiet.
Reverse Breath | i4:belly in and up,o5:belly out | 33 | 2 | Taoist reverse breathing. Your belly draws in as you breathe in and relaxes as you breathe out.
Lifting the Sky | i5:push your palms up,h2:stretch,o7:arms float down | 21 | 1 | The first movement of the Eight Brocades. Push the sky up, then let your arms come down.
Gather and Sink | i5:gather with your arms,o7:press down softly | 25 | 1 | Gather fresh air with wide arms and press it down to your lower belly.
Still and Relaxed | i4:"still",o6:"relaxed" | 30 | 1 | The words "jing" and "song" from Chinese breathing practice: still on the way in, relaxed on the way out.
Six Healing Sounds | i4,o6:"sss",i4,o6:"chway",i4,o6:"shhh",i4,o6:"haaa",i4,o6:"hooo",i4,o6:"shee" | 5 | 1 | A Taoist practice. Six quiet sounds on the breath out, one for each group of organs in the tradition.
Small Heavenly Circle | i6:up your back,h1,o6:down your front,h1 | 21 | 2 | Let your attention travel up your spine on the breath in and down the front of your body on the breath out.
Standing Like a Tree | i4:grow taller,o4,i4:sink your roots,o6 | 20 | 1 | Stand with soft knees and arms as if you hug a tree. Grow up with one breath and root down with the next.
Cloud Hands | i3:shift to the left,o3,i3:shift to the right,o3 | 25 | 1 | Move your weight from one leg to the other, with your hands passing in front of you like clouds.
Pulling the Bow | i3:draw the bow,h2:aim,o4:let go | 32 | 1 | Another of the Eight Brocades. Draw a bow to one side, aim, and let go. Change sides every breath.
`],
['light', 'Light nose breathing', 'Breathe less, and quieter', `
Light Breathing | i2.5:half a breath,o3.5,h1 | 42 | 2 | Breathe less than you want to, so softly that you hardly feel it. A light feeling of needing air is the goal, not a strong one.
Many Small Holds | i2,o2,h4,i3,o4 | 20 | 1 | Short holds after a small breath out, with an easy breath in between. A gentle start with reduced breathing.
Feather Breath | i3:so soft,o4:a feather stays still | 42 | 1 | Imagine a feather under your nose. Breathe so quietly that it would not move.
Slow and Low | i4:sides widen,o6:sides soften | 30 | 1 | Put your hands on your lowest ribs. Breathe through your nose and feel your sides widen.
Humming Nose Breath | i4:through your nose,o5:hum | 33 | 1 | Humming makes the air in your nose vibrate, and studies measure much more nitric oxide there while you hum.
Unblock Your Nose | i2,o2,h10:pinch your nose,i3:soft,o3,i3:soft,o3,i3:soft,o3 | 8 | 2 | A small breath out, a hold with your nose pinched, then soft breaths through your nose.
Light Breathing with Pauses | i3:half a breath,o4,h3 | 30 | 2 | As light breathing, with a longer rest. Go back to normal if you start to gasp.
Nose Only Walk | i3:three steps,o3:three steps,h2:two steps | 38 | 1 | Walk with your mouth closed. Two steps without air after each breath out.
Less Is More | i4,o4,i3,o4,i2,o4 | 14 | 2 | Your breaths in get smaller while the breaths out stay the same.
Cool In, Warm Out | i4:air is cool,h1,o5:air is warm | 30 | 1 | Keep your attention at your nose. Cool air comes in, warm air goes out.
One Side at a Time | i4:open side only,o6:both sides | 30 | 1 | Most noses have one side that is more open. Breathe in there, and out through both.
`],
['hold', 'Breath hold training', 'Get used to needing air', `
First Holds | i4,h10,o6,i3,o4 | 11 | 1 | A 10-second hold, a slow breath out and one breath to recover. A good first step.
Hold Ladder | i4,h8,o5,i4,h12,o5,i4,h16,o5,i4,h20,o5 | 4 | 2 | Each hold is 4 seconds longer. After the longest one you start again at the bottom.
Less Rest Each Time | i3,h15,o4,i3,o4,i3,o4,i3,o4,i3,h15,o4,i3,o4,i3,o4,i3,h15,o4,i3,o4 | 3 | 2 | The idea of a CO2 table: the holds stay the same, and the rest before each one gets shorter.
Longer Each Time | i3,o5,i4,h15,o5,i3,o5,i4,h25,o5,i3,o5,i4,h35,o5 | 3 | 3 | The idea of an O2 table: the rest stays the same, and the holds get longer.
Empty Lung Holds | i3,o5,h8,i3,o4,i3,o4 | 10 | 2 | Holds after the breath out feel stronger than holds with full lungs. Two easy breaths in between.
Full and Empty | i4,h12,o6,h6 | 12 | 3 | One hold with full lungs and one with empty lungs in every breath.
Thirty Second Club | i3,o5 | 6x5 / i4,f30,o6 | 2 | Six calm breaths, then a 30-second hold with full lungs. Four times.
Forty-Five Second Club | i3.5,o6 | 7x4 / i5,f45,o8 | 3 | For when 30 seconds feels easy. Stay soft in your face and your belly.
One Minute Club | i4,o7 | 8x4 / i5,f60,o8 | 3 | Three holds of a full minute, with a minute and a half of calm breathing before each.
Empty Lung Rounds | i4,o5 | 6x5 / e15 | 2 | Calm breathing with a 15-second empty hold between rounds. Breathe in when you need to.
Swallow and Stay | i4,h15:swallow when it gets hard,o6,i4,o6 | 9 | 2 | Swallowing or relaxing your belly makes the urge to breathe softer. Practice it in short holds.
Steady Fifteens | i5,h15,o8 | 11 | 2 | The same hold again and again, and a breath out of 8 seconds to stay relaxed.
`],
['voice', 'Voice and speaking', 'Breath support before you speak', `
Steady Hiss | i4,o8:hiss "sss" | 20 | 1 | The classic breath support exercise of singers. Keep the "sss" equally loud from start to end.
Farinelli, Four | i4,h4:ribs stay wide,o4 | 25 | 2 | Named after the 18th-century singer. Equal in, hold and out, and keep your ribs wide during the hold.
Farinelli Ladder | i3,h3,o3,i4,h4,o4,i5,h5,o5,i6,h6,o6 | 5 | 3 | The full exercise: one second more for each part of every breath, up to six.
Quick Breath, Long Phrase | i1:quick and quiet,o9:speak one sentence | 20 | 2 | Speakers have little time to breathe in. Take a fast, silent breath and say one long sentence on it.
Lip Trill | i3,o7:lips buzz "brrr" | 20 | 1 | Let your lips flap like a horse. It warms up your voice and shows if your air flows evenly.
Hum Up and Down | i3,o5:hum up,i3,o5:hum down | 13 | 1 | Slide your hum from low to high on one breath, and back down on the next.
Pulsed Breath | i3,o1:"ff",h0.5,o1:"ss",h0.5,o1:"sh",h0.5,o1:"ff" | 20 | 2 | Short pushes of air from your belly. This wakes up the muscles that carry your voice.
Siren | i4,o4:"woo" going up,o4:"woo" going down | 20 | 1 | One breath, one big slide. Like a siren that comes and goes.
Ready to Speak | i4:stand tall,h1,o6:"mmm",i2:quick,o5:say your first line | 12 | 1 | Stand tall, hum once and say the first line of your talk. Do it backstage or in your car.
Slow the Talk | i3,o4:say a few words,h2:pause,i3,o6:say a sentence,h2:pause | 14 | 1 | Practice pausing. Each pause is a place to breathe, and your listeners like it too.
Puppy Pant | i0.5:"ha",o0.5:"ha" | 20x3 / n30 | 2 | Light, quick panting with your hand on your belly. Singers use it to feel the diaphragm.
Candle Control | i4,o8:bend the flame | 20 | 1 | Blow so evenly that an imaginary candle flame bends but does not go out.
Count Out Loud | i3,o3:count to 5,i3,o5:count to 10,i4,o7:count to 15 | 10 | 1 | The same voice, more numbers on one breath. Stop when your voice gets tight.
`],
['quick', 'Quick resets', 'One to two minutes', `
Three Deep Breaths | i5,h3,o8 | 4 | 1 | One minute and a little more. For the lift, the car or the waiting room.
Double Sigh | i2,t1,o5 | 8 | 1 | The physiological sigh: two breaths in, one long breath out. Your body does it by itself when it needs a reset.
One Minute Box | i3,h3,o3,h3:relax your jaw | 5 | 1 | Five small boxes and you are done.
Traffic Light | i3:red,h2:orange,o5:green | 9 | 1 | Use it while you wait: on a platform, in a line or for a page to load. Not behind the wheel.
Five Finger Minute | i3:press thumb and index,o4,i3:thumb and middle,o4,i3:thumb and ring finger,o4,i3:thumb and little finger,o4 | 3 | 1 | Press your thumb to one finger for every breath. Nobody sees it under the table.
Doorway Breath | i4:stop here,h1,o4:leave it behind,i4:step in,o6:arrive | 4 | 1 | Before you go through a door, take two breaths. Leave one place and arrive in the next.
Screen Break | i4:look far away,o6:blink slowly | 9 | 1 | Look at the farthest thing you can see. Your eyes rest while you breathe.
Cold Water Minute | i4:face the cold,o8:slow down | 6 | 1 | For a cold shower. The cold makes you gasp; a long breath out brings you back.
Snap Awake | i1,i1,o1 | 16x2 / n15 | 2 | Two quick sniffs and one short puff. Two short rounds to shake off a dip.
Hot Tea | i3:smell the tea,o6:cool it down | 9 | 1 | Hold a real or imaginary cup. Smell it, then blow over it gently.
Before You Reply | i4,h4:wait,o6 | 5 | 1 | Got a message that makes you angry? Do this first, then answer.
Stretch and Yawn | i4:stretch wide,t1,h1,o5:yawn it out | 7 | 1 | Reach out your arms, top up your breath and let a real yawn come.
`],
['sport', 'Sport warm-up', 'Ready before you move', `
Warm-Up Ramp | i4,o4,i3,o3,i3,o3,i2,o2,i2,o2 | 9 | 1 | From calm to active in one cycle, so your breathing is ready before your muscles ask for it.
Rib Opener | i4:reach to one side,h2,o4:back to center | 30 | 1 | Lean to one side on each breath in and feel your ribs open. Change sides every breath.
Brace and Breathe | i3,h3:tighten your core,o3:"tss" | 20 | 2 | How lifters breathe: fill your belly, make your core tight, then breathe out through your teeth.
Runner's Rhythm | i1.5:three steps,o1:two steps | 60x2 / n30 | 1 | Three steps in, two steps out. The breath out starts on a different foot each time.
Steady Cadence | i2:two steps,o2:two steps | 75 | 1 | An easy jogging rhythm. Can you still speak a short sentence? Then the speed is right.
Race Start | i3,h3,o3,i2,h2,o2,i1,h1,o1 | 10 | 2 | Triangles that get smaller. You end up sharp, not out of breath.
Walk and Hold | i3:walk,o3:walk,h5:keep walking,i3:walk,o4:walk | 15 | 2 | Short holds after the breath out while you walk slowly. Stand still if you feel dizzy.
Squat Breath | i3:go down,o2:stand up | 20x3 / n30 | 1 | In on the way down, out on the way up. Slow squats, or sitting down and standing up.
Game Face | i4,h4:see yourself do it,o4,h2 | 21 | 1 | See your first move in your mind during each hold. Athletes call it visualization.
Punch It Out | i2,o0.5:punch,o0.5:punch,o0.5:punch | 20x3 / n30 | 2 | One breath in and three short breaths out, as boxers do. Punch the air with each one.
`],
['recover', 'Recovery', 'Come down after effort', `
Pursed Lips | i2:through your nose,o4:through your lips | 50 | 1 | Breathe out as if you whistle. Hospitals teach it to people who are short of breath, because it slows the breath out.
Cool-Down Steps | i2,o2,i2,o3,i3,o4,i3,o5,i4,o6 | 9 | 1 | Starts close to the speed of someone who just stopped running, and ends slow.
Legs Up the Wall | i4,o6:feel your legs drain,h1 | 27 | 1 | Lie down with your legs up against a wall. Nothing to do but breathe.
Lean Forward and Breathe | i3:into your back,o5:through your lips | 30 | 1 | Lean forward with your hands on your knees. Your back has room to open while you catch your breath.
Muscle Melt | i4:find a sore muscle,h2,o7:let it melt | 23 | 1 | Choose a muscle that worked hard today and give it a few breaths. Then go to the next one.
Heart Rate Down | i3,o6,i4,o8 | 15 | 1 | Two breaths with the same shape, one short and one long. Feel your pulse with two fingers if you like.
Stretch and Hold On | i4,o6:go a bit deeper,i4,o6:stay there | 15 | 1 | For any stretch. Go deeper on one breath out and stay there on the next.
Rest Day Breath | i5,t1,h1,o8 | 20 | 1 | A full breath with a top-up and a very long breath out, for the days you do nothing.
Shake It Loose | i2,o3:shake one leg,i2,o3:shake the other leg,i4,o7:stand still | 15 | 1 | Loosen your legs, then stand still for one long breath.
Travel Recovery | i4,h3,o5,h1,i4,o8 | 13 | 1 | After a long trip or a long day on your feet. Loosen your shoes first.
`],
['warm', 'Warm up and cool down', 'Breathing for heat and for cold', `
Cooling Breath | i4:through a rolled tongue,h1,o6:through your nose | 27 | 1 | Sitali. Roll your tongue like a straw and breathe in over it. The air feels cool right away.
Hissing Breath | i4:through your teeth,h1,o6:through your nose | 27 | 1 | Sitkari, for people who cannot roll their tongue. Breathe in between your teeth with a soft hiss.
Cooling Breath with Hold | i4:through a rolled tongue,h4,o8:through your nose | 19 | 2 | The cooling breath in the 1:1:2 ratio. Nice on a hot day.
Inner Fire | i4:a flame below your navel,h8:the flame grows,o6:warmth spreads | 17 | 2 | A simple, gentle form of tummo from Tibet. Picture a small flame that grows while you hold.
Inner Fire, Vase Breath | i5:push it down,h12:round like a vase,o5 | 14 | 3 | Vase breathing. Hold the air low in your belly, without pressure in your head.
Warm Hands | i3:rub your hands,o3:rub your hands,i3:hands on your face,o6 | 20 | 1 | Rub your palms together for one breath and put them on your face for the next.
Fire and Water | i1:fire,o1:fire,i1:fire,o1:fire,i1:fire,o1:fire,i4:water,o8:water | 15 | 2 | Three quick breaths to warm up, one long breath to cool down.
Before the Ice Bath | i3,o6,i3,o6,i4,h2,o10 | 9 | 2 | Calm breathing to do on dry land, before you go into the cold. Never do breath holds or fast breathing in water.
Summer Sigh | i3:through your teeth,t1,o6:through your mouth | 30 | 1 | A double breath in over your teeth and a long, airy breath out.
Steam Breath | i3,o5:fog up a mirror | 30 | 1 | Breathe out as if you fog up a mirror. Warm, moist air, good for a dry throat.
`],
['lungs', 'Lung and rib strength', 'More room to breathe', `
Full Yoga Breath | i3:belly,i3:ribs,i2:chest,h2,o3:chest,o3:ribs,o3:belly | 16 | 2 | Fill every part from the bottom up, and empty every part from the top down.
Breath Stacking | i2,h1,i2,h1,t1,h3,o6 | 18 | 2 | Small breaths on top of each other until your lungs are really full. Stop before it hurts.
Side Breathing | i4:into your left side,o5,i4:into your right side,o5 | 17 | 1 | Put a hand on your ribs and breathe into it, left and right in turn.
Resisted Breath In | i5:through one nostril,o4:through both | 33 | 2 | Close one nostril halfway for the breath in. Your breathing muscles have to work for it.
Straw Breathing | i3,o8:through a straw | 27 | 1 | Use a real straw or make a small opening with your lips. The breath out gets long by itself.
Huff and Clear | i3,h2,o1:"huff",i3,o5 | 20 | 1 | From lung physiotherapy: one deep breath, a short hold, and a "huff" as if you clean your glasses.
Back Body Breath | i5:widen your back,h2,o6:soften | 23 | 1 | Hug yourself or lie in child's pose, and send the breath to your back.
Long Road Out | i3,o7,i3,o8,i3,o9,i3,o10 | 7 | 2 | The breath out grows to 10 seconds. Breathe out softly, so you have air until the end.
Arms Up, Arms Down | i4:arms up,h3:stay tall,o5:arms down | 25 | 1 | Raised arms lift your ribs, so more air fits in.
Deep and Easy | i6,h4,o6,i3,o4 | 13 | 2 | One very full breath, then an easy one so you do not get dizzy.
Balloon Breath | i4,o2:blow,h1,o2:blow,h1,o2:blow,h1,o2:blow | 18 | 2 | Blow up an imaginary balloon in four puffs on one breath.
`],
['morning', 'Morning', 'Start the day well', `
Sunrise | i4:arms rise,h1,o4:arms come down | 33 | 1 | Lift your arms like the sun and let them come down. Stand by a window if you can.
Good Morning Ladder | i3,o5,i4,o5,i5,o5,i5,o4,i5,o3 | 7 | 1 | It starts with long breaths out, to wake up softly, and ends with long breaths in, to get going.
Stretch in Bed | i4:stretch your legs,o4,i4:stretch your arms,o4,i4:stretch everything,h2,o6 | 11 | 1 | Before you get up and before you look at your phone.
Set an Intention | i4:"today I will",h3,o5:say it in your mind | 25 | 1 | Choose one word or one plan for the day and repeat it with every breath.
Fresh Air | i5:chest wide open,o3:let go | 38 | 1 | Open a window. A breath in that is longer than the breath out wakes you up gently.
Wake the Belly | i0.5,o0.5:pull your belly in,i0.5,o0.5:pull your belly in,i0.5,o0.5:pull your belly in,i0.5,o0.5:pull your belly in,i4,o6 | 20 | 2 | Four quick belly breaths and one slow one. Do it before breakfast.
Three Good Things | i4:one good thing,o5,i4:a second one,o5,i4:a third one,o5 | 11 | 1 | Think of three small things you look forward to or are thankful for.
Slow Start Box | i4,h1,o4,h2 | 27 | 1 | A box with short holds, soft enough for the first five minutes of the day.
Shower Breath | i3,o3:hum,i3,o5:hum louder | 21 | 1 | Hum under the warm water and hear the room sing along. It wakes up your voice as well.
Mountain Morning | i5:stand like a mountain,h3,o5,h1 | 21 | 1 | Both feet on the floor, tall and still. One short hold to feel how steady you stand.
`]
];
const LEVELS = ['Easy', 'Medium', 'Advanced'], KIND = { i: 'in', t: 'top', h: 'hold', o: 'out' };
const slug = s => 's-' + s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-');

/* A new step starts after a comma that is followed by a letter and a number, so a cue may have commas too */
const readSteps = text => text.split(/,(?=[itho]\d)/).map(x => {
  const m = x.match(/^([itho])(\d+(?:\.\d)?)(?::(.+))?$/);
  if (!m) throw new Error('Not a step: ' + x);
  return { type: KIND[m[1]], sec: +m[2], ...(m[3] ? { how: m[3] } : {}) };
});
const readBetween = text => text.split(',').map(x => {
  const m = x.trim().match(/^([iofen])(\d+)$/);
  if (!m) throw new Error('Not a step between rounds: ' + x);
  const sec = +m[2];
  return { i: { type: 'in', sec }, o: { type: 'out', sec }, f: { type: 'hold', sec, full: true }, e: { type: 'hold', sec, full: false }, n: { type: 'rest', sec } }[m[1]];
});
/* Fast breathing (12 or more breaths a minute, or breaths without a pause) and holds from 15 seconds get a safety note */
function needsCare(w) {
  const sec = w.steps.reduce((n, s) => n + s.sec, 0), breaths = w.steps.filter((s, i) => s.type === 'in' && (w.steps[i - 1] || w.steps.at(-1)).type !== 'in').length;
  const holds = [...w.steps, ...(w.between || [])].filter(s => s.type === 'hold').map(s => s.sec);
  return Math.max(w.retention, ...holds) >= 15 || breaths * 60 / sec >= 12 && !/steps/.test(w.steps[0].how) || /^(Connected|Circular)/.test(w.name);
}
function readLine(line, type) {
  const [name, steps, length, level, about] = line.split(' | '), m = length.match(/^(\d+)(?:x(\d+))?(?: r(\d+))?(?: \/ (.+))?$/);
  if (!m || !about) throw new Error('Not a line: ' + line);
  const w = { id: slug(name), name, type, about, grade: +level, steps: readSteps(steps), cycles: +m[1], rounds: +(m[2] || 1), retention: +(m[3] || 0), ...(m[4] ? { between: readBetween(m[4]) } : {}) };
  return { ...w, care: needsCare(w) };
}
const types = TYPES.map(([id, name, small]) => ({ id, name, small }));
const works = TYPES.flatMap(([id, , , text]) => text.trim().split('\n').map(l => readLine(l, id)));
const api = { types, works, LEVELS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Library = api;
})(typeof self !== 'undefined' ? self : this);
