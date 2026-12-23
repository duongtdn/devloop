// Plays a lesson. The place in the lesson is in seconds.
let playing = false;
let place = 0;

export function play() {
  playing = true;
  return place;
}

export function moveTo(seconds) {
  place = seconds;
}
