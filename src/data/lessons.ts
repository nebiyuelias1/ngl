import type { Focus } from '../types'

export interface Question { id: string; area: Focus; lesson: string; q: string; right: string; wrong: string[]; why: string; ev: string }
export interface Lesson { id: string; area: Focus; title: string; tags: string[]; cards: string[]; qs: Question[] }
type Q = [q: string, right: string, wrong: string[], why: string, ev: string]
const L = (id: string, area: Focus, title: string, tags: string[], cards: string[], qs: Q[]): Lesson =>
  ({ id, area, title, tags, cards, qs: qs.map(([q, right, wrong, why, ev], i) => ({ id: `${id}-${i + 1}`, area, lesson: id, q, right, wrong, why, ev })) })

export const lessons: Lesson[] = [
  /* ───────── Mobility & aches ───────── */
  L('back-why', 'mobility', 'Why backs ache', ['back'], [
    'Low back pain is very common, and it often gets better within a few weeks. A clear cause is not always found.',
    'The spine is only part of the story. Stress, beliefs about pain and pain elsewhere in the body all affect how long it lasts.',
    'So the plan works on several things at once: movement, strength, sleep and confidence.',
  ], [
    ['How does most low back pain behave?', 'It usually improves within a few weeks', ['It always needs surgery', 'It never fully goes away'], 'Back pain usually improves within a few weeks, though it can return.', 'nhs-back'],
    ['Is a clear cause always found?', 'No, often it is not obvious', ['Yes, a scan always shows it', 'Yes, it is always a disc'], 'It is not always obvious what causes back pain, and it often improves on its own.', 'nhs-back'],
    ['Which of these can make back pain more persistent?', 'Psychological distress', ['Drinking tap water', 'Being left-handed'], 'Distress and pain in several places raise the risk of long-lasting back pain.', 'lancet-lbp'],
    ['What shapes low back pain, according to the Lancet review?', 'Body, mind and surroundings together', ['Only the shape of your spine', 'Only your age'], 'Beliefs, culture and social factors matter alongside the physical ones.', 'lancet-lbp'],
  ]),
  L('back-move', 'mobility', 'Keep moving', ['back'], [
    'Long bed rest is not recommended for ordinary back pain. Staying active and carrying on with daily life is.',
    'Exercise also helps prevent the next episode. Exercise plus education cut the risk of one by almost half in a 2016 review.',
    'Belts and insoles did not show a benefit. Your own movement is the better tool.',
  ], [
    ['Your back is stiff today. What is usually best?', 'Stay active within comfort', ['Stay in bed for a few days', 'Avoid moving until it is gone'], 'Advice is to stay active and avoid long periods in bed.', 'nhs-back'],
    ['What lowered the risk of a back pain episode most clearly?', 'Exercise combined with education', ['Back belts', 'Shoe insoles'], 'Exercise with education cut the risk by about 45%.', 'lbp-prevent'],
    ['Did back belts prevent back pain?', 'No, they showed no benefit', ['Yes, by half', 'Only in runners'], 'Low-quality evidence suggested belts do not reduce risk.', 'lbp-prevent'],
    ['Does learning about back pain alone prevent it?', 'No, it needs exercise alongside', ['Yes, completely', 'Yes, if you read daily'], 'Education alone had no effect. That is why this app asks you to move too.', 'lbp-prevent'],
  ]),
  L('back-flags', 'mobility', 'When to get help', ['back'], [
    'Serious causes of back pain are rare, but a few signs need fast medical care.',
    'Go to emergency care for: symptoms in both legs, numbness around the genitals or anus, new bladder or bowel changes, chest pain, or pain after a serious accident.',
    'See a doctor if it does not improve after a few weeks, stops daily activities, or comes with unexplained weight loss.',
  ], [
    ['Which sign needs emergency care?', 'Numbness around the genitals or anus', ['Stiffness after sitting', 'Soreness the day after lifting'], 'Loss of feeling there, or bladder and bowel changes, needs immediate care.', 'nhs-back'],
    ['Back pain with tingling or weakness in both legs means:', 'Get emergency help', ['Stretch harder', 'Wait a month'], 'Symptoms in both legs are on the emergency list.', 'nhs-back'],
    ['Back pain has not improved after a few weeks at home. What now?', 'See a doctor', ['Ignore it', 'Double your training'], 'A few weeks without improvement is a good reason to be examined.', 'nhs-back'],
    ['Back pain plus feeling hot, shivery and unwell:', 'Needs urgent medical advice', ['Is normal after a run', 'Means you need a longer warm-up'], 'Feeling generally unwell with back pain calls for urgent advice.', 'nhs-back'],
  ]),
  L('back-scans', 'mobility', 'What scans really show', ['back'], [
    'Scan reports use alarming words such as "degeneration" and "bulge".',
    'A review looked at scans of over 3,000 people with no pain at all. About a third of 20-year-olds already had disc degeneration.',
    'Many of these changes are a normal part of ageing, a bit like grey hair. They need to be read alongside your symptoms.',
  ], [
    ['Do people without back pain show disc degeneration on scans?', 'Yes, very often', ['Never', 'Only after injuries'], 'It was found in 37% of pain-free 20-year-olds and 96% of 80-year-olds.', 'imaging'],
    ['A disc bulge on a scan:', 'Can be present with no pain at all', ['Always causes pain', 'Means you must stop exercising'], 'Bulges were seen in 30% of pain-free 20-year-olds.', 'imaging'],
    ['What happens to these findings with age?', 'They become more common', ['They disappear', 'They stay the same'], 'Degenerative features rise with age and are often part of normal ageing.', 'imaging'],
    ['How should a scan be read?', 'Together with your symptoms', ['On its own', 'By comparing it with a friend’s'], 'The authors say findings must be interpreted in the context of the person.', 'imaging'],
  ]),
  L('back-bend', 'mobility', 'Is bending dangerous?', ['back'], [
    '"Never round your back" is common advice. The research behind it is weak.',
    'A 2020 review did not find that bending the lower back more while lifting leads to back pain.',
    'A neutral back is still a sensible way to learn heavy lifts. But a rounded back while tying your shoes is not a threat.',
  ], [
    ['Is a bent lower back when lifting a proven cause of back pain?', 'No, studies did not show that', ['Yes, it is proven', 'Only for tall people'], 'Greater bending was not a risk factor, though the evidence is low quality.', 'lifting'],
    ['People with back pain, compared with those without, lifted with:', 'Slightly less bending', ['Much more bending', 'Only one hand'], 'In some studies people with pain bent about 6 degrees less.', 'lifting'],
    ['How strong is this evidence?', 'Low quality', ['Beyond doubt', 'There are no studies'], 'The included studies were of low quality, so keep an open mind.', 'lifting'],
    ['Why can fear of movement matter?', 'Beliefs about pain affect how it develops', ['Fear shortens the spine', 'It does not matter at all'], 'How people think about pain plays a role in lasting disability.', 'lancet-lbp'],
  ]),
  L('stretch-what', 'mobility', 'What stretching does', ['stretch'], [
    'Stretching reliably makes you more flexible. Gains level off at around 4 minutes per session and 10 minutes a week.',
    'Pushing harder did not help more. A mild pull is enough.',
    'Stretching alone did not reduce chronic back pain in a large review, which is why your routine also trains your trunk.',
  ], [
    ['When do weekly flexibility gains level off?', 'Around 10 minutes a week', ['Around 2 hours a week', 'They never do'], 'No extra benefit was seen beyond 10 minutes a week.', 'stretch-dose'],
    ['Does stretching harder work better?', 'No, intensity made no difference', ['Yes, pain means progress', 'Only in the morning'], 'Stretching intensity did not change the results.', 'stretch-dose'],
    ['Who tends to gain the most from stretching?', 'People who start out stiff', ['People who are already flexible', 'Only people under 20'], 'Poorer starting flexibility went with larger gains.', 'stretch-dose'],
    ['Did stretching alone reduce chronic back pain in the 118-trial review?', 'No', ['Yes, better than anything else', 'It was not studied'], 'Most exercise types reduced pain, with stretching the exception.', 'lbp-nma'],
  ]),
  L('strength-flex', 'mobility', 'Lifting can loosen you', ['stretch'], [
    'You can gain range of motion in the gym, not only on a mat.',
    'When trials compared strength training with stretching, the gains in range of motion were not clearly different.',
    'Use a full, comfortable range. It is also what the 2026 ACSM guidance links with better strength.',
  ], [
    ['Strength training compared with stretching for range of motion:', 'Gave similar gains', ['Made people stiffer', 'Did nothing'], 'Pooled trials found no clear difference.', 'strength-rom'],
    ['Which range is linked with better strength gains?', 'A complete range of motion', ['The shortest range', 'Only the bottom half'], 'The ACSM review lists full range among the things that improved strength.', 'acsm'],
    ['How certain is the finding on lifting and flexibility?', 'Promising, but studies differed a lot', ['Completely settled', 'Based on one person'], 'There were 11 varied studies, so more research is needed.', 'strength-rom'],
    ['What does your plan do with this?', 'Combines full-range lifting with short stretching', ['Replaces all stretching with sprints', 'Avoids deep positions for good'], 'Both can improve range of motion, so the plan uses both.', 'strength-rom'],
  ]),
  L('back-walk', 'mobility', 'Walk and run for your back', ['back'], [
    'A 2024 Lancet trial tested a simple walking program in 701 adults who had just recovered from back pain.',
    'The walkers stayed free of a new episode for a median of 208 days, versus 112 days without the program.',
    'Running can be fine too. A small trial of run-walk intervals reduced long-term back pain.',
  ], [
    ['What did the walking program do?', 'Delayed the return of back pain', ['Caused more back pain', 'Had no effect'], 'Median time to the next episode was 208 days versus 112.', 'walkback'],
    ['What was the program built on?', 'Progressive walking plus education', ['Sprinting daily', 'Wearing a belt'], 'It was individual, gradual and included education.', 'walkback'],
    ['What did run-walk training do for chronic back pain?', 'Reduced pain and disability', ['Made it worse', 'Was banned early'], 'Pain and disability fell compared with the waiting list.', 'asteroid'],
    ['Why be cautious about the running result?', 'Only 40 people took part', ['It was in animals', 'It lasted one day'], 'It is a promising but small trial.', 'asteroid'],
  ]),

  /* ───────── Strength ───────── */
  L('why-lift', 'strength', 'Why lift at all?', ['strength'], [
    'Strength work builds muscle and strength, and also improves balance and walking speed.',
    'People who do some strength work tend to live longer. The link was strongest at around 30–60 minutes a week.',
    'That kind of study cannot prove cause, but it fits with what trials show about strength and function.',
  ], [
    ['Besides muscle, what did resistance training improve?', 'Balance and walking speed', ['Eyesight', 'Height'], 'The ACSM review found gains in several measures of physical function.', 'acsm'],
    ['How much weekly strength work had the strongest link with lower risk of early death?', 'About 30–60 minutes', ['At least 5 hours', 'Exactly 10 minutes'], 'Risk was lowest around 30–60 minutes a week.', 'lift-mortality'],
    ['Does that study prove lifting makes you live longer?', 'No, it shows a link', ['Yes, beyond doubt', 'It shows the opposite'], 'It followed people over time without assigning them to train.', 'lift-mortality'],
    ['How many days a week should adults do strength work?', 'At least 2', ['Exactly 7', 'None if you run'], 'Guidelines ask for major muscle groups on 2 or more days.', 'nhs-pa'],
  ]),
  L('sets-reps', 'strength', 'Sets and reps that work', ['strength', 'progress'], [
    'For strength, the 2026 ACSM review points to heavier loads, a full range, 2–3 sets, and at least 2 sessions a week.',
    'For muscle growth, total weekly sets matter more: 10 or more per muscle was better than fewer.',
    'Your plan starts below that and builds up, because consistency and a happy back come first.',
  ], [
    ['How many sets per exercise were linked with better strength?', '2–3', ['Exactly 1', '8–10'], 'Strength was enhanced with 2–3 sets.', 'acsm'],
    ['For muscle growth, which weekly volume did better?', '10 or more sets per muscle', ['2 sets per muscle', 'Volume made no difference'], 'Higher volumes enhanced growth.', 'acsm'],
    ['When should the lift you care about most go?', 'Early in the session', ['Always last', 'On a separate day only'], 'Strength gains were better for lifts done at the beginning.', 'acsm'],
    ['Do you need special equipment for results?', 'No, equipment type did not consistently matter', ['Yes, only barbells work', 'Yes, only machines work'], 'Equipment type did not consistently change outcomes.', 'acsm'],
  ]),
  L('effort', 'strength', 'How hard is hard enough?', ['strength', 'progress'], [
    '"Reps in reserve" means how many more good reps you could have done.',
    'Strength grew about the same whether people stopped close to failure or further away. Muscle size gained a bit more closer to failure.',
    'Stopping with 2–3 left gives you most of the benefit while your technique stays clean.',
  ], [
    ['You stop a set and could have done 2 more reps. That is:', '2 reps in reserve', ['Failure', 'A warm-up'], 'Reps in reserve counts what you had left.', 'rir'],
    ['Must you train to failure to get stronger?', 'No', ['Yes, every set', 'Yes, on the last day of the week'], 'Training to failure did not consistently improve results.', 'acsm'],
    ['What benefits more from going closer to failure?', 'Muscle size', ['Strength', 'Neither, it is harmful'], 'Only muscle growth was meaningfully affected.', 'rir'],
    ['How firm is this evidence?', 'Exploratory, so treat it as a guide', ['Final', 'Purely opinion'], 'The authors urge caution because effort was estimated.', 'rir'],
  ]),
  L('progress', 'strength', 'Getting unstuck', ['progress'], [
    'Muscles adapt to what you ask of them, so the ask has to grow slowly.',
    'This app uses a simple rule: reach the top of the rep range on every set, then take the smallest weight jump.',
    'When progress stops for 3 sessions, it drops the weight about 10% and builds back up. That is a common coaching method, not a law of nature.',
  ], [
    ['What kind of training does the ACSM recommend for healthy adults?', 'Progressive resistance training', ['The same weight forever', 'Only stretching'], 'Adults should do progressive training.', 'acsm'],
    ['Adjusting weights to how you perform, versus a fixed plan:', 'Gives similar strength gains', ['Stops all progress', 'Doubles your gains'], 'Both approaches improved strength by similar amounts.', 'autoreg'],
    ['You hit 10 reps on all sets of an 8–10 exercise. Next time:', 'Add the smallest weight jump', ['Double the weight', 'Drop the exercise'], 'Progressive training means raising the demand. Small jumps keep it manageable.', 'acsm'],
    ['Does planned variation in your program (periodisation) clearly beat simple progress?', 'Not consistently', ['Always', 'Only for beginners'], 'Periodisation did not consistently change outcomes.', 'acsm'],
  ]),
  L('resting', 'strength', 'Rest is part of the set', ['strength'], [
    'Rest lets you repeat good sets.',
    'Both short and long rests can build muscle. In trained people, longer rests may have a small edge.',
    'To fit 45 minutes, your plan pairs exercises for different muscles. One rests while the other works.',
  ], [
    ['Can short rests build muscle?', 'Yes', ['No, never', 'Only for legs'], 'Both short and long rests may be useful.', 'rest'],
    ['For trained people, which may have a slight edge?', 'Longer rests', ['No rest at all', 'Resting a full hour'], 'Newer studies suggest a possible advantage for longer rests.', 'rest'],
    ['Why does your plan pair a squat with a row?', 'Different muscles, so one rests while the other works', ['To tire your grip', 'Because rows need squats'], 'It saves time while each muscle still gets a longer rest, which may help.', 'rest'],
    ['Is there enough evidence to name one perfect rest time?', 'No', ['Yes, 37 seconds', 'Yes, 10 minutes'], 'The review says more research is needed.', 'rest'],
  ]),
  L('warm-up', 'strength', 'Warm up with a purpose', ['strength'], [
    'A warm-up improved performance in 79% of the measures studied.',
    'Easy movement plus lighter sets of the first lift is enough.',
    'Long held stretches are better kept for your daily routine. Before lifting, use moving stretches.',
  ], [
    ['What did warming up do for performance?', 'Usually improved it', ['Usually ruined it', 'Nothing'], 'It helped in 79% of the measures examined.', 'warmup'],
    ['Which stretching gave small to moderate performance gains?', 'Dynamic stretching', ['Holding each stretch for 5 minutes', 'None of them'], 'Moving stretches done shortly before activity helped.', 'stretch-acute'],
    ['Does static stretching before exercise clearly prevent overuse injuries?', 'No clear effect', ['Yes, completely', 'It causes them'], 'There was no clear effect on all-cause or overuse injuries.', 'stretch-acute'],
    ['If you do hold stretches in a warm-up, what should follow?', 'Some active movement', ['A nap', 'Nothing'], 'With dynamic activity afterwards, performance was not clearly affected.', 'stretch-acute'],
  ]),
  L('soreness', 'strength', 'Soreness and recovery tools', ['sore'], [
    'Soreness a day or two after new exercise is common. It is not a score for how good the session was.',
    'Massage had the best evidence for easing soreness. Cool-downs mostly did not help.',
    'Foam rolling has small effects and fits better in a warm-up.',
  ], [
    ['Which method reduced soreness most?', 'Massage', ['Static stretching', 'Skipping dinner'], 'Massage was the most effective method in the review.', 'soreness'],
    ['Does an active cool-down reduce soreness?', 'Mostly no', ['Yes, always', 'Only if it lasts an hour'], 'Most evidence shows no meaningful reduction.', 'cooldown'],
    ['Foam rolling is best described as:', 'A small help, mainly in a warm-up', ['Essential for recovery', 'Dangerous'], 'Its effects were rather minor.', 'foam'],
    ['Is a cool-down harmful to your long-term gains?', 'No', ['Yes, it erases them', 'Yes, for runners'], 'Regular cool-downs did not weaken training adaptations.', 'cooldown'],
  ]),
  L('lift-run', 'strength', 'Lifting and running together', ['strength', 'run-load'], [
    'You may have heard that cardio kills gains. For strength and size, the research says no.',
    'Explosive power is the exception, mainly when both are done back to back.',
    'If both land on one day, separate them by 3 hours or more if you can. Otherwise lift first.',
  ], [
    ['Does adding cardio reduce muscle growth?', 'No, not overall', ['Yes, by half', 'Only cycling does'], 'The pooled difference was close to zero.', 'concurrent'],
    ['What can suffer when you combine them?', 'Explosive strength', ['Maximal strength', 'Balance'], 'Explosive strength gains were slightly smaller.', 'concurrent'],
    ['When was that effect strongest?', 'When both were in the same session', ['When done on separate days', 'When sleeping well'], 'Separating sessions by at least 3 hours avoided it.', 'concurrent'],
    ['What did heavy lifting do for runners?', 'Improved running performance', ['Slowed them down', 'Raised VO₂max a lot'], 'Time-trial performance improved without a change in VO₂max.', 'runner-strength'],
  ]),

  /* ───────── Cardio ───────── */
  L('how-much', 'cardio', 'How much cardio?', ['cardio'], [
    'The target for adults is 150 minutes of moderate or 75 minutes of vigorous activity a week. You can mix them.',
    'Running usually counts as vigorous, so your three weekly runs may already cover it.',
    'Not there yet? Some is clearly better than none.',
  ], [
    ['How much moderate activity should adults aim for each week?', 'At least 150 minutes', ['20 minutes', '1,000 minutes'], 'Or 75 minutes of vigorous activity, or a mix.', 'nhs-pa'],
    ['Running usually counts as:', 'Vigorous activity', ['Light activity', 'It does not count'], 'Running is on the list of vigorous activities.', 'nhs-pa'],
    ['75 minutes of vigorous activity is worth about:', '150 minutes of moderate activity', ['30 minutes of moderate activity', 'A day of sitting'], 'They give similar health benefits.', 'nhs-pa'],
    ['Insufficiently active people have a risk of death that is:', '20–30% higher', ['The same', '10 times higher'], 'Compared with people who are sufficiently active.', 'who-pa'],
  ]),
  L('talk-test', 'cardio', 'The talk test', ['easy-run', 'cardio'], [
    'You do not need a watch to judge effort. Your breathing tells you.',
    'Moderate effort: you can talk but not sing. Vigorous: only a few words between breaths.',
    'On easy runs, stay where you can speak in sentences. If you cannot, slow down or walk.',
  ], [
    ['At moderate effort you can:', 'Talk but not sing', ['Sing a whole song', 'Not say a word'], 'That is the simple talk test.', 'nhs-pa'],
    ['You can only say a few words between breaths. Your effort is:', 'Vigorous', ['Light', 'Moderate'], 'Short of breath after a few words means vigorous.', 'nhs-pa'],
    ['Your easy run leaves you unable to talk. Do this:', 'Slow down', ['Speed up', 'Hold your breath'], 'Easy running should sit below the vigorous level.', 'nhs-pa'],
    ['Which of these is usually moderate activity?', 'Brisk walking', ['Sprinting up hills', 'Sleeping'], 'Brisk walking is the classic example.', 'nhs-pa'],
  ]),
  L('easy-runs', 'cardio', 'Most runs should be easy', ['easy-run', 'cardio'], [
    'Many runners go a bit too hard every time.',
    'In one study, recreational runners doing about three quarters of their training easy improved their 10 km time by 5.0%. Those running more at medium effort improved 3.6%.',
    'The gap was not statistically certain, but both groups got faster, and easy runs are easier to recover from.',
  ], [
    ['In the study, how much of the "polarised" group’s training was easy?', 'About 77%', ['About 10%', 'None'], 'Most time was at low intensity with a smaller hard part.', 'polarized'],
    ['What happened to both groups?', 'They both got faster', ['They both got slower', 'Nobody changed'], 'Improvements were 5.0% and 3.6%.', 'polarized'],
    ['How sure can we be that mostly-easy training is better?', 'Leaning yes, but not certain', ['Completely sure', 'It was proven wrong'], 'The main difference was not statistically significant.', 'polarized'],
    ['What is a good check that a run is easy?', 'You can hold a conversation', ['You cannot speak', 'Your legs burn'], 'Being able to talk points to moderate effort or below.', 'nhs-pa'],
  ]),
  L('spike', 'cardio', 'The one-run rule', ['run-load'], [
    'You may know the rule "add no more than 10% a week". A study of 5,205 runners suggests looking at single runs instead.',
    'Injuries rose when one run was more than 10% longer than the longest run of the past 30 days. Week-to-week change showed no link.',
    'That is why this app caps your longest run, not your weekly total. The study used distance; the app uses minutes as a stand-in.',
  ], [
    ['What raised the injury rate?', 'One run much longer than your recent longest', ['Running on a Tuesday', 'Running slowly'], 'Going more than 10% past the longest run of the last 30 days raised it.', 'run-spike'],
    ['Your longest run in the past month was 40 minutes. A careful next longest is:', '44 minutes', ['60 minutes', '80 minutes'], '10% more than 40 is 44.', 'run-spike'],
    ['What did the study find for week-to-week changes?', 'No link with injury', ['The strongest link', 'It halved injuries'], 'The weekly ratio showed no relationship.', 'run-spike'],
    ['More than doubling your longest run changed the injury rate how?', 'It more than doubled', ['It fell', 'No change'], 'The rate was about 2.3 times higher.', 'run-spike'],
  ]),
  L('runner-lift', 'cardio', 'Strong runners run better', ['cardio', 'run-load'], [
    'Lifting heavy weights improved performance in middle and long-distance runners.',
    'It did this without raising VO₂max.',
    'Combining methods, such as heavy lifting with jumping drills, may help even more. First build a base.',
  ], [
    ['Which training helped runners perform better?', 'Strength training with high loads', ['Only stretching', 'Skipping runs'], 'High loads had a moderate effect on performance.', 'runner-strength'],
    ['Did strength training raise VO₂max?', 'No', ['Yes, by 30%', 'Yes, more than running'], 'None of the methods improved VO₂max.', 'runner-strength'],
    ['What may work better than one method?', 'Combining strength methods', ['Using lighter and lighter weights', 'Lifting once a year'], 'Combined training had the largest effect.', 'runner-strength'],
    ['Will cardio stop you getting stronger?', 'No', ['Yes', 'Only after age 30'], 'Maximal strength gains were not reduced.', 'concurrent'],
  ]),
  L('steps', 'cardio', 'Do you need 10,000 steps?', ['cardio'], [
    '10,000 is a fine goal, but there is nothing magic about it.',
    'A 2025 review linked about 7,000 steps a day with clear health benefits, compared with 2,000.',
    'On days without a run, a couple of short walks gets many people there.',
  ], [
    ['Which daily total was linked with clear health benefits?', 'About 7,000 steps', ['Only 10,000 or more', 'Only 20,000 or more'], '7,000 may be a more realistic target for many people.', 'steps'],
    ['Is 10,000 steps a bad goal?', 'No, it still suits more active people', ['Yes, it is harmful', 'Yes, it has no benefit'], 'The authors call it a viable target for active people.', 'steps'],
    ['Why not say steps "cause" the benefit?', 'The studies observed people over time', ['Steps cannot be counted', 'Nobody took part'], 'Observational studies can miss other differences between people.', 'steps'],
    ['Which was also linked with more steps?', 'Fewer depressive symptoms', ['Taller height', 'Less sleep'], 'Risk of depressive symptoms was about 22% lower at 7,000 steps.', 'steps'],
  ]),
  L('sitting', 'cardio', 'Break up your sitting', ['cardio', 'back'], [
    'Long sitting is hard on blood sugar after meals.',
    'Standing up now and then helps a little. Light walking helps more.',
    'A two-minute walk is enough to count, and gives a stiff back a change of position.',
  ], [
    ['Which break lowered blood sugar more?', 'Light walking', ['Standing still', 'Crossing your legs'], 'Walking breaks beat standing breaks.', 'sitting'],
    ['Did standing breaks help at all?', 'Yes, compared with constant sitting', ['No, they were worse', 'They doubled blood sugar'], 'Standing lowered blood sugar after meals a little.', 'sitting'],
    ['Did either type of break change systolic blood pressure?', 'No', ['Yes, a lot', 'Only standing did'], 'No effect was seen on systolic blood pressure.', 'sitting'],
    ['More sitting is linked with:', 'Poorer health outcomes', ['Stronger bones', 'Better sleep'], 'It is linked with heart disease, cancer and type 2 diabetes.', 'who-pa'],
  ]),
  L('circuits', 'cardio', 'What circuits are good for', ['cardio'], [
    'Circuits string exercises together with short rests, so your heart works while your muscles do.',
    'Across 45 studies, circuit training improved strength and raised VO₂max by about 6%.',
    'Most of that was before-and-after data, so this app uses circuits for variety and busy days, not to replace your main lifts.',
  ], [
    ['What did circuit training improve?', 'Both strength and aerobic fitness', ['Only flexibility', 'Neither'], 'Strength went up and VO₂max rose about 6%.', 'circuit'],
    ['Why does the app not replace lifting with circuits?', 'The review did not show they beat ordinary lifting', ['Circuits are banned', 'They are always harmful'], 'Most results compared people before and after.', 'circuit'],
    ['A good use for a circuit is:', 'A day with only 20 minutes', ['Replacing sleep', 'Your first session after an injury'], 'Circuits train strength and fitness together, so they suit short sessions.', 'circuit'],
    ['Circuit training can be counted as:', 'Very vigorous activity', ['Rest', 'Stretching'], 'It is listed as an example of very vigorous activity.', 'nhs-pa'],
  ]),

  /* ───────── Nutrition ───────── */
  L('protein', 'nutrition', 'How much protein?', ['protein'], [
    'Protein gives your muscles material to repair and grow after training.',
    'Benefits for muscle levelled off near 1.6 g per kg of body weight a day. For a 75 kg person that is about 120 g.',
    'The extra gain from supplements was small. The training does most of the work.',
  ], [
    ['Where did muscle benefits from protein level off?', 'About 1.6 g per kg a day', ['About 5 g per kg a day', 'At any amount above zero'], 'More than that gave no further gain in lean mass.', 'protein'],
    ['Roughly how much is that for a 75 kg person?', '120 g a day', ['40 g a day', '300 g a day'], '75 × 1.6 = 120.', 'protein'],
    ['How big was the extra effect of protein supplements?', 'Small', ['Larger than training itself', 'Negative'], 'About 0.3 kg more lean mass on average.', 'protein'],
    ['Which foods are good plant sources of protein and fibre?', 'Lentils, beans and chickpeas', ['Butter and cream', 'Fizzy drinks'], 'Pulses are recommended as part of a healthy diet.', 'who-diet'],
  ]),
  L('fibre', 'nutrition', 'Fibre, the quiet hero', ['food'], [
    'WHO advises at least 25 g of fibre a day from food. Many people fall short.',
    'Higher intakes were linked with less heart disease, type 2 diabetes and bowel cancer.',
    'Easy wins: oats, beans, lentils, whole-grain bread, and fruit with the skin on.',
  ], [
    ['What is the daily fibre target for adults?', 'At least 25 g', ['2 g', '200 g'], 'WHO recommends at least 25 g of naturally occurring fibre.', 'who-diet'],
    ['Higher fibre intake was linked with lower risk of:', 'Type 2 diabetes and heart disease', ['Broken nails', 'Short sight'], 'The evidence covers several long-term diseases.', 'fiber'],
    ['Which swap adds fibre?', 'White rice → brown rice', ['Apple → apple juice', 'Beans → cheese'], 'Replacing refined grains with whole grains is expected to help.', 'fiber'],
    ['Where should most carbohydrate come from?', 'Whole grains, vegetables, fruit and pulses', ['Sweets', 'White bread only'], 'That is WHO’s advice for most people.', 'who-diet'],
  ]),
  L('fruit-veg', 'nutrition', 'Fruit and veg: how much?', ['food'], [
    'The WHO minimum is 400 g a day, about five 80 g portions.',
    'Each extra 200 g was linked with about 8% lower risk of heart disease, up to about 800 g.',
    'Frozen and canned count too, if they have no added sugar or much salt.',
  ], [
    ['What is the WHO minimum for adults?', '400 g a day', ['50 g a day', '2 kg a day'], 'At least 400 g of fruit and vegetables.', 'who-diet'],
    ['Up to what amount were benefits still seen?', 'About 800 g a day', ['About 100 g a day', 'No upper level was studied'], 'Reductions in risk were seen up to 800 g for most outcomes.', 'fruitveg'],
    ['Do frozen vegetables count?', 'Yes', ['No', 'Only in winter'], 'Frozen and canned are good too, without added sugar or much sodium.', 'who-diet'],
    ['Is fruit juice as good as whole fruit?', 'No, limit it', ['Yes, drink it freely', 'It is better'], 'Juice contains significant amounts of free sugars.', 'who-diet'],
  ]),
  L('sugar-upf', 'nutrition', 'Sugar and ultra-processed food', ['food'], [
    'Free sugars are those added to food, plus the sugar in honey, syrups and juice. WHO says under 10% of energy, or about 50 g.',
    'In a tightly controlled study, people ate about 500 kcal more a day when their food was ultra-processed, without being told to.',
    'You do not need to ban anything. Make minimally processed food your default.',
  ], [
    ['Which of these is a free sugar?', 'Honey', ['The sugar in a whole apple', 'The starch in oats'], 'Honey, syrups and juice count along with added sugar.', 'who-diet'],
    ['What is the WHO limit for free sugars at 2,000 kcal a day?', 'About 50 g', ['About 5 g', 'About 200 g'], 'That is 10% of energy. Under 25 g may be even better.', 'who-diet'],
    ['On the ultra-processed diet people ate:', 'About 500 kcal more a day', ['The same', 'About 500 kcal less'], 'They could eat as much as they wanted on both diets.', 'upf'],
    ['How long was each diet followed?', 'Two weeks', ['Ten years', 'One meal'], 'It is a strong but short study.', 'upf'],
  ]),
  L('fats', 'nutrition', 'Fats worth eating', ['food'], [
    'Your body needs fat. The type matters more than fear of it.',
    'Choose unsaturated fats: fish, nuts, avocado, and olive or rapeseed oil. Keep saturated fat under 10% of energy.',
    'In people at high heart risk, a Mediterranean diet with olive oil or nuts led to fewer heart attacks, strokes and heart deaths combined.',
  ], [
    ['Which fat source is mostly unsaturated?', 'Olive oil', ['Butter', 'Coconut oil'], 'Unsaturated fats are preferable to saturated ones.', 'who-diet'],
    ['How did the Mediterranean diet compare with a reduced-fat diet?', 'Fewer major heart events', ['More heart events', 'No one finished the study'], 'Events were about 30% lower in people at high risk.', 'predimed'],
    ['How often should you eat oily fish?', 'At least once a week', ['Never', 'At every meal'], 'Two portions of fish a week, one of them oily.', 'fish'],
    ['Which is an oily fish?', 'Sardines', ['Cod', 'Canned tuna'], 'Tuna and cod do not count as oily fish.', 'fish'],
  ]),
  L('labels', 'nutrition', 'Read a label in 10 seconds', ['food'], [
    'Use the "per 100 g" column so you can compare products fairly. Pack portions are often smaller than yours.',
    'High means more than 22.5 g sugars, 5 g saturated fat or 1.5 g salt per 100 g. Low means 5 g sugars, 1.5 g saturated fat or 0.3 g salt, or less.',
    'Ingredients are listed by weight, biggest first.',
  ], [
    ['Which column lets you compare two products fairly?', 'Per 100 g', ['Per portion', 'The front picture'], 'Portion sizes differ between makers.', 'labels'],
    ['A cereal has 28 g of sugars per 100 g. That is:', 'High', ['Medium', 'Low'], 'More than 22.5 g per 100 g is high.', 'labels'],
    ['What does the first ingredient tell you?', 'There is more of it than anything else', ['It is the healthiest', 'It is the newest'], 'Ingredients are listed in descending order of weight.', 'labels'],
    ['A soup has 0.2 g of salt per 100 g. That is:', 'Low', ['High', 'Dangerous'], '0.3 g or less per 100 g is low.', 'labels'],
  ]),
  L('water', 'nutrition', 'Drinking enough', ['food'], [
    'A simple guide is 6 to 8 cups of fluid a day, and more in heat or during long activity.',
    'Pale yellow urine is a good sign.',
    'Tea, coffee and milk count. For most workouts, plain water is all you need.',
  ], [
    ['What urine colour suggests you drink enough?', 'Clear pale yellow', ['Dark amber', 'Orange'], 'Aim for clear pale yellow.', 'water'],
    ['Do tea and coffee count towards fluids?', 'Yes', ['No, they never count', 'Only decaf'], 'Water, lower-fat milk, tea and coffee all count.', 'water'],
    ['When do you need more than usual?', 'When it is hot or you are active for long', ['When it is cold and you rest', 'Never'], 'Heat and long activity raise your needs.', 'water'],
    ['What is the best way to replace fluid lost in sweat?', 'Water', ['Fizzy drinks', 'Coffee only'], 'Water is the best choice for most people.', 'water'],
  ]),
  L('supplements', 'nutrition', 'Which supplements are worth it?', ['food'], [
    'Most are not needed. Vitamins did little or nothing to prevent heart disease, cancer or death in a large review.',
    'Creatine and caffeine are the exceptions with solid evidence for exercise performance.',
    'In the UK, vitamin D is worth considering in autumn and winter. If you take medicine or have a condition, ask a clinician first.',
  ], [
    ['Which supplement has strong evidence for exercise performance?', 'Creatine', ['Vitamin E', 'Beta carotene'], 'It improves performance and is well tolerated by healthy people.', 'creatine'],
    ['Did vitamin supplements prevent heart disease in the JAMA review?', 'Little or no benefit', ['Yes, by half', 'Only vitamin C'], 'They had little or no effect on heart disease, cancer or death.', 'vitamins'],
    ['Beta carotene supplements in people at high risk of lung cancer:', 'Raised the risk', ['Prevented it', 'Had no effect'], 'More is not always better.', 'vitamins'],
    ['Caffeine helps which kind of exercise most?', 'Aerobic', ['Stretching', 'None'], 'The effect is generally larger for aerobic exercise.', 'caffeine-perf'],
  ]),

  /* ───────── Recovery ───────── */
  L('sleep-need', 'recovery', 'How much sleep?', ['sleep'], [
    'Adults should regularly sleep 7 hours or more. That is an expert consensus based on many studies.',
    'It is the cheapest recovery tool you have.',
    'The app asks about sleep each day, and lightens training after a very short night.',
  ], [
    ['How much sleep should adults get regularly?', '7 or more hours', ['4 hours', 'Exactly 10 hours'], 'This is the consensus for adults aged 18 to 60.', 'sleep-need'],
    ['Where does the 7-hour advice come from?', 'A sleep expert consensus', ['A mattress advert', 'One person’s diary'], 'Two sleep medicine societies reviewed the evidence.', 'sleep-need'],
    ['After a very bad night, when does performance hold up better?', 'In the morning', ['Late in the evening', 'At midnight'], 'Morning exercise was largely unaffected, later exercise was.', 'sleep-loss'],
    ['Does regular exercise help sleep?', 'Yes, quality improves', ['No, it ruins it', 'Only swimming does'], 'Regular exercise had moderate benefits for sleep quality.', 'exercise-sleep'],
  ]),
  L('sleep-better', 'recovery', 'Sleep better tonight', ['sleep'], [
    'Go to bed and get up at similar times, even on days off.',
    'Put screens away for the last hour. Keep the room quiet, dark and cool.',
    'Still awake after about 20 minutes? Get up, do something calm, and return when sleepy.',
  ], [
    ['Which habit makes it easier to fall asleep?', 'Regular bed and wake times', ['A different bedtime each night', 'A big meal in bed'], 'A routine tells your body when it is time to sleep.', 'sleep-tips'],
    ['You have been awake for 20 minutes or more. Try to:', 'Get up and do something calm', ['Stay and force it', 'Scroll on your phone'], 'Return to bed when you feel sleepy.', 'sleep-tips'],
    ['What kind of bedroom helps most?', 'Quiet, dark and cool', ['Bright and warm', 'With the TV on'], 'Those conditions make sleep easier.', 'sleep-tips'],
    ['When should you put screens away?', 'About an hour before bed', ['Only once in bed', 'It does not matter'], 'The advice is to avoid them for an hour before bed.', 'sleep-tips'],
  ]),
  L('caffeine', 'recovery', 'Caffeine: friend and thief', ['sleep'], [
    'Caffeine improves many kinds of exercise performance.',
    'It also cut sleep by about 45 minutes in a review of 24 studies.',
    'To protect sleep, have your last coffee about 9 hours before bed. Strong pre-workout drinks need even longer, about 13 hours.',
  ], [
    ['How much sleep did caffeine cost on average?', 'About 45 minutes', ['About 2 minutes', 'About 5 hours'], 'It also reduced deep sleep.', 'caffeine-sleep'],
    ['You sleep at 11 pm. When should your last coffee be?', 'Around 2 pm', ['9 pm', '10:30 pm'], 'About 9 hours before bed.', 'caffeine-sleep'],
    ['A pre-workout drink before an evening session:', 'Can easily hurt your sleep', ['Helps you sleep', 'Has no caffeine'], 'A typical serving needs about 13 hours before bed.', 'caffeine-sleep'],
    ['Does caffeine help exercise?', 'Yes, across many tasks', ['No', 'Only chess'], 'An umbrella review of 21 meta-analyses supports it.', 'caffeine-perf'],
  ]),
  L('alcohol', 'recovery', 'Alcohol and sleep', ['sleep'], [
    'A drink can make you feel sleepy, so it seems to help.',
    'But even about two drinks reduced REM sleep, and more made it worse.',
    'Fewer drinks, earlier in the evening, is the simple fix.',
  ], [
    ['What does alcohol do to REM sleep?', 'Reduces it', ['Increases it', 'Nothing'], 'The effect was seen from about two drinks.', 'alcohol-sleep'],
    ['What happens with more alcohol?', 'REM sleep is disrupted more', ['Sleep gets better', 'The effect disappears'], 'It worsened as the dose rose.', 'alcohol-sleep'],
    ['Why do people think it helps?', 'High doses may make you fall asleep faster', ['It contains melatonin', 'It cools the room'], 'Falling asleep faster came with worse REM disruption.', 'alcohol-sleep'],
    ['The NHS suggests avoiding alcohol:', 'In the last 1 to 2 hours before bed', ['Only at lunch', 'Only on Mondays'], 'Alcohol and nicotine can both disturb sleep.', 'sleep-tips'],
  ]),
  L('sleep-perform', 'recovery', 'Sleep and performance', ['sleep'], [
    'Losing sleep makes exercise worse, especially when you cut the end of the night short.',
    'The effect grows with each hour you have been awake.',
    'It works both ways: regular exercise makes sleep better.',
  ], [
    ['What does sleep loss do to performance?', 'Lowers it', ['Raises it', 'Nothing'], 'The overall effect on exercise was negative.', 'sleep-loss'],
    ['You slept badly and must train. When is best?', 'In the morning', ['As late as possible', 'At 2 am'], 'Evening performance suffered more consistently.', 'sleep-loss'],
    ['Each extra hour awake before exercise:', 'Lowered performance slightly', ['Raised performance', 'Had no pattern'], 'By about 0.4% per hour.', 'sleep-loss'],
    ['What effect does regular exercise have on sleep quality?', 'A moderate benefit', ['A large harm', 'None'], 'It improved sleep quality and helped people fall asleep.', 'exercise-sleep'],
  ]),
  L('mood', 'recovery', 'Move for your mood', ['mind'], [
    'Physical activity eases symptoms of depression, anxiety and distress.',
    'A review of reviews found this across many groups, including healthy people.',
    'It can sit alongside other care. If you are struggling, talk to a professional as well.',
  ], [
    ['Physical activity and symptoms of anxiety:', 'Activity reduces them', ['Activity causes them', 'There is no link'], 'Benefits were seen for depression, anxiety and distress.', 'mood'],
    ['Who benefited?', 'Many groups, including healthy people', ['Only athletes', 'Only teenagers'], 'Benefits appeared across a wide range of adults.', 'mood'],
    ['Which effort had larger effects on symptoms?', 'Higher intensity', ['No effort', 'Only very light'], 'Higher intensity was linked with greater improvement.', 'mood'],
    ['More daily steps were linked with:', 'Fewer depressive symptoms', ['More depressive symptoms', 'Nothing'], 'Risk was about 22% lower at 7,000 steps than at 2,000.', 'steps'],
  ]),
  L('breathing', 'recovery', 'Breathe to settle down', ['mind'], [
    'Breathing exercises lowered stress in a review of 12 trials. The effect was small to medium.',
    'The authors warn against hype, as many studies had weaknesses.',
    'It is free and takes 5 minutes. Try breathing in for 4 seconds and out for 6.',
  ], [
    ['What did breathwork do for stress?', 'Lowered it by a small to medium amount', ['Cured it', 'Raised it'], 'Compared with control groups, stress was lower.', 'breath'],
    ['Why be careful with big claims about it?', 'Many studies had a moderate risk of bias', ['It is dangerous', 'It was never studied'], 'The authors ask for better studies.', 'breath'],
    ['What else improved besides stress?', 'Anxiety and depressive symptoms', ['Eyesight', 'Muscle size'], 'Effects were similar in size.', 'breath'],
    ['Where can slow breathing also help?', 'Winding down before bed', ['Replacing sleep', 'Replacing meals'], 'Breathing exercises are a suggested way to relax before sleep.', 'sleep-tips'],
  ]),
  L('habits', 'recovery', 'How habits stick', ['mind'], [
    'The "21 days" rule is a myth. Healthy habits took a median of about 2 months, and anywhere from 4 to 335 days.',
    'Morning habits, and ones you chose yourself, tended to be stronger.',
    'Streaks and points give a nudge, but the effect gets smaller once the game stops. The aim is a habit that no longer needs them.',
  ], [
    ['About how long does a healthy habit take to form?', 'Around 2 months, with big differences', ['Exactly 21 days', '3 days'], 'Medians were 59–66 days; the full range was 4–335 days.', 'habit'],
    ['Which habits tended to be stronger?', 'Morning habits you chose yourself', ['Late-night habits picked by others', 'Random ones'], 'Timing and personal choice both mattered.', 'habit'],
    ['What do points and streaks do for activity?', 'Increase it somewhat', ['Nothing', 'Double it for life'], 'Gamified programs raised activity, and the effect was smaller later.', 'gamify'],
    ['Why does this app quiz you?', 'Quizzes improve learning', ['To catch you out', 'To fill time'], 'Testing raised learning by a medium amount.', 'quiz'],
  ]),
]

export const lesson = (id: string) => lessons.find(l => l.id === id)
export const questionsOf = (l: Lesson) => l.qs
export const allQuestions = () => lessons.flatMap(l => l.qs)

export interface Myth { text: string; fact: boolean; why: string; ev: string }
export const myths: Myth[] = [
  { text: 'You should rest in bed until back pain is gone.', fact: false, why: 'Staying active is the advice. Long bed rest is not.', ev: 'nhs-back' },
  { text: 'Pain-free people often have disc changes on scans.', fact: true, why: 'Even 37% of pain-free 20-year-olds do.', ev: 'imaging' },
  { text: 'Running always makes back pain worse.', fact: false, why: 'A small trial of run-walk training reduced chronic back pain.', ev: 'asteroid' },
  { text: 'Back belts prevent back pain.', fact: false, why: 'They showed no benefit.', ev: 'lbp-prevent' },
  { text: 'A walking program can delay the return of back pain.', fact: true, why: 'Median 208 days versus 112 in the WalkBack trial.', ev: 'walkback' },
  { text: 'Harder stretching gives better flexibility.', fact: false, why: 'Intensity made no difference.', ev: 'stretch-dose' },
  { text: 'Lifting through a full range can improve flexibility.', fact: true, why: 'Strength training matched stretching for range of motion.', ev: 'strength-rom' },
  { text: 'Every set must go to failure to build strength.', fact: false, why: 'Training to failure did not consistently help.', ev: 'acsm' },
  { text: 'Cardio destroys your muscle gains.', fact: false, why: 'Muscle size and maximal strength were not reduced.', ev: 'concurrent' },
  { text: 'Heavy lifting can make runners faster.', fact: true, why: 'High-load training improved running performance.', ev: 'runner-strength' },
  { text: 'Giving each muscle its own day builds more than full-body sessions.', fact: false, why: 'With the same weekly work, results were similar in 14 studies.', ev: 'split' },
  { text: 'Using different exercises for a muscle can help more parts of it grow.', fact: true, why: 'In one 12-week trial, varied leg training grew all four parts of the front thigh.', ev: 'vary' },
  { text: 'You need 10,000 steps a day to benefit.', fact: false, why: 'About 7,000 was already linked with clear benefits.', ev: 'steps' },
  { text: 'One much longer run can raise your injury risk.', fact: true, why: 'Going over 10% past your recent longest run raised it.', ev: 'run-spike' },
  { text: 'A cool-down prevents soreness.', fact: false, why: 'Most evidence says it does not.', ev: 'cooldown' },
  { text: 'Frozen vegetables count towards your daily amount.', fact: true, why: 'Frozen and canned are good choices too.', ev: 'who-diet' },
  { text: 'Coffee does not count towards your fluids.', fact: false, why: 'Tea and coffee both count.', ev: 'water' },
  { text: 'More protein always means more muscle.', fact: false, why: 'Benefits level off near 1.6 g per kg a day.', ev: 'protein' },
  { text: 'A multivitamin protects you from heart disease.', fact: false, why: 'Supplements had little or no benefit there.', ev: 'vitamins' },
  { text: 'Honey counts as free sugar.', fact: true, why: 'So do syrups and fruit juice.', ev: 'who-diet' },
  { text: 'Canned tuna counts as oily fish.', fact: false, why: 'Salmon, sardines and mackerel do; tuna does not.', ev: 'fish' },
  { text: 'An afternoon coffee can shorten your sleep.', fact: true, why: 'Finish coffee about 9 hours before bed.', ev: 'caffeine-sleep' },
  { text: 'Alcohol improves sleep quality.', fact: false, why: 'It reduces REM sleep, even at about two drinks.', ev: 'alcohol-sleep' },
  { text: 'It takes 21 days to build a habit.', fact: false, why: 'The median was about 2 months.', ev: 'habit' },
  { text: 'Exercise can ease symptoms of anxiety.', fact: true, why: 'Seen across many groups of adults.', ev: 'mood' },
  { text: 'If you cannot sleep, stay in bed and keep trying.', fact: false, why: 'After about 20 minutes, get up and do something calm.', ev: 'sleep-tips' },
]

export interface MatchSet { title: string; pairs: [string, string][]; ev: string }
export const matchSets: MatchSet[] = [
  { title: 'Exercise and main muscle', pairs: [['Goblet squat', 'Quads'], ['Romanian deadlift', 'Hamstrings'], ['Lat pulldown', 'Upper back'], ['Bench press', 'Chest'], ['Calf raise', 'Calves']], ev: 'acsm' },
  { title: 'Food and what it brings', pairs: [['Lentils', 'Fibre'], ['Salmon', 'Omega-3 fats'], ['Olive oil', 'Unsaturated fat'], ['Fruit juice', 'Free sugars'], ['Butter', 'Saturated fat']], ev: 'who-diet' },
  { title: 'Numbers worth knowing', pairs: [['Moderate activity a week', '150 min'], ['Fruit and veg a day', '400 g'], ['Fibre a day', '25 g'], ['Strength days a week', '2 or more'], ['Vigorous activity a week', '75 min']], ev: 'nhs-pa' },
  { title: 'What each thing is for', pairs: [['Bird dog', 'Trunk control'], ['Hip flexor stretch', 'Front of the hip'], ['Knee-to-wall rocks', 'Ankle mobility'], ['Open book', 'Upper back rotation'], ['Pallof press', 'Resisting twist']], ev: 'lbp-guide' },
  { title: 'High or low per 100 g?', pairs: [['2 g salt', 'High salt'], ['3 g sugars', 'Low sugars'], ['30 g sugars', 'High sugars'], ['0.2 g salt', 'Low salt'], ['8 g saturated fat', 'High saturated fat']], ev: 'labels' },
  { title: 'Sleep facts', pairs: [['Nightly target', '7+ hours'], ['Last coffee before bed', '9 hours'], ['Still awake? Get up after', '20 minutes'], ['Screens away before bed', '1 hour'], ['Alcohol lowers', 'REM sleep']], ev: 'sleep-tips' },
]
