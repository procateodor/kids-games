// The shared voice lines (Romanian source, English beside it): the lines every game uses (`shared.*`), written by
// tools/build-levels.mjs into content/voice/lines.{ro,en}.json. Each game's own lines are its fragment,
// content/voice/games/<gameId>.{ro,en}.json (D-120: Țup's Path and Martinel's Scale moved there from the generator).

export const sharedVoice = {
  'shared.success.1': 'Minunat!',
  'shared.success.2': 'Ai reușit!',
  'shared.success.3': 'Foarte bine!',
  'shared.success.4': 'Super! Așa se face!',
  'shared.flawless.1': 'Din prima! Ce ochi ager ai!',
  'shared.flawless.2': 'Fără nicio greșeală! Ești grozav!',
  'shared.flawless.3': 'Din prima încercare! Bravo ție!',
  'shared.streak.1': 'Trei din trei! Ești de neoprit!',
  'shared.retry.1': 'Aproape! Mai încearcă o dată.',
  'shared.retry.2': 'Hopa! Hai să mai încercăm.',
  'shared.retry.3': 'Nu-i nimic. Încearcă altfel.',
  'shared.next': 'Hai la următorul!',
  'shared.sticker': 'Ai câștigat un abțibild nou!',
  'shared.locked': 'Nivelul acesta se deschide cu un adult.',
  'shared.locked.offline': 'Nivelul acesta are nevoie de internet prima dată.',
};

export const sharedVoiceEn = {
  'shared.success.1': 'Wonderful!',
  'shared.success.2': 'You did it!',
  'shared.success.3': 'Very good!',
  'shared.success.4': 'Great! That’s how you do it!',
  'shared.flawless.1': 'First try! What sharp eyes you have!',
  'shared.flawless.2': 'Not a single mistake! You’re brilliant!',
  'shared.flawless.3': 'Right on the first try! Good for you!',
  'shared.streak.1': 'Three in a row! You’re unstoppable!',
  'shared.retry.1': 'So close! Try once more.',
  'shared.retry.2': 'Oops! Let’s try again.',
  'shared.retry.3': 'Never mind. Try another way.',
  'shared.next': 'On to the next one!',
  'shared.sticker': 'You won a new sticker!',
  'shared.locked': 'This level opens with a grown-up.',
  'shared.locked.offline': 'This level needs the internet the first time.',
};
