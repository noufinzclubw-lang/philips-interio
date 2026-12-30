// Every stock clip and photo used on the site. Shared by the page and by scripts/media.mjs.
// d = wide screens, m = phones. start/len are seconds, frames = how many stills the scroll plays through.
// crop: true cuts a tall 9:16 slice from a wide clip. cropX places it: 0 left, .5 middle (default), 1 right.
// grade is an optional ffmpeg colour filter.
(globalThis.window || globalThis).SOURCES = {
  scenes: {
    hero: {
      d: { url: 'https://videos.pexels.com/video-files/11630727/11630727-uhd_3840_2160_25fps.mp4', start: 0, len: 5.8, frames: 96 },
      m: { url: 'https://videos.pexels.com/video-files/11630727/11630727-uhd_3840_2160_25fps.mp4', start: 0, len: 5.8, frames: 72, crop: true }
    },
    workshop: {
      d: { url: 'https://videos.pexels.com/video-files/7493219/7493219-hd_2048_1080_25fps.mp4', start: 0, len: 22, frames: 90 },
      m: { url: 'https://videos.pexels.com/video-files/7492603/7492603-hd_1080_2048_25fps.mp4', start: 0, len: 22, frames: 68 }
    },
    kitchen: {
      d: { url: 'https://videos.pexels.com/video-files/7578540/7578540-uhd_3840_2160_30fps.mp4', start: 3, len: 9, frames: 90, grade: 'colorbalance=rm=.07:gm=.01:bm=-.09:rh=.03:bh=-.05,eq=gamma=1.08:saturation=1.08' },
      m: { url: 'https://videos.pexels.com/video-files/7578540/7578540-uhd_3840_2160_30fps.mp4', start: 3, len: 9, frames: 68, crop: true, cropX: .2, grade: 'colorbalance=rm=.07:gm=.01:bm=-.09:rh=.03:bh=-.05,eq=gamma=1.08:saturation=1.08' }
    }
  },
  // full-width backgrounds, saved larger than the service photos
  wide: {
    quote: 'https://images.pexels.com/photos/19689230/pexels-photo-19689230.jpeg'
  },
  photos: {
    ceiling: 'https://images.pexels.com/photos/7166945/pexels-photo-7166945.jpeg',
    tv: 'https://images.pexels.com/photos/3423817/pexels-photo-3423817.jpeg',
    wardrobe: 'https://images.pexels.com/photos/7587809/pexels-photo-7587809.jpeg',
    bed: 'https://images.pexels.com/photos/34496715/pexels-photo-34496715.jpeg',
    stairs: 'https://images.pexels.com/photos/13005094/pexels-photo-13005094.jpeg',
    office: 'https://images.pexels.com/photos/35203642/pexels-photo-35203642/free-photo-of-modern-open-office-with-cubicles-and-computers.jpeg'
  }
};
