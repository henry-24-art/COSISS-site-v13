/** Stand-in photographs for COSISS at MUBAS, Blantyre, offered in the website builder's picture picker.
 *  Every image reference points to a verified stand-in asset in /public/assets/img/ (see /credits). */

export interface StandInPhoto {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  sizes: string;
}

export const PHOTOS: Record<string, StandInPhoto> = {
  aboutLab: {
    src: "/assets/img/photo-f176820520.jpg",
    srcSet:
      "/assets/img/photo-f176820520-500.jpg 500w, /assets/img/photo-f176820520-960.jpg 960w, /assets/img/photo-f176820520.jpg 1280w",
    width: 1280,
    height: 853,
    alt: "Stand-in photo of students working in a computer lab",
    sizes: "(min-width: 1024px) 40vw, 100vw",
  },
  codeMonitor: {
    src: "/assets/img/photo-f62049414-960.jpg",
    srcSet:
      "/assets/img/photo-f62049414-500.jpg 500w, /assets/img/photo-f62049414-960.jpg 960w",
    width: 960,
    height: 640,
    alt: "Stand-in photo of source code on a monitor",
    sizes: "(min-width: 1024px) 42vw, 100vw",
  },
  workshopTable: {
    src: "/assets/img/photo-f57884744-960.jpg",
    srcSet:
      "/assets/img/photo-f57884744-500.jpg 500w, /assets/img/photo-f57884744-960.jpg 960w",
    width: 960,
    height: 722,
    alt: "Stand-in photo of people at a workshop table with laptops",
    sizes: "(min-width: 1024px) 52vw, 100vw",
  },
  serverRacks: {
    src: "/assets/img/photo-f44808038-960.jpg",
    srcSet:
      "/assets/img/photo-f44808038-500.jpg 500w, /assets/img/photo-f44808038-960.jpg 960w",
    width: 960,
    height: 640,
    alt: "Stand-in photo of server rack cabling",
    sizes: "96px",
  },
  codeSyntax: {
    src: "/assets/img/photo-f62297721-960.jpg",
    srcSet:
      "/assets/img/photo-f62297721-500.jpg 500w, /assets/img/photo-f62297721-960.jpg 960w",
    width: 960,
    height: 640,
    alt: "Stand-in photo of code on a screen",
    sizes: "96px",
  },
  lectureHall: {
    src: "/assets/img/photo-f149049984-960.jpg",
    srcSet:
      "/assets/img/photo-f149049984-500.jpg 500w, /assets/img/photo-f149049984-960.jpg 960w",
    width: 960,
    height: 722,
    alt: "Stand-in photo of a lecture hall",
    sizes: "96px",
  },
  demoPitch: {
    src: "/assets/img/photo-f169523041.jpg",
    srcSet:
      "/assets/img/photo-f169523041-500.jpg 500w, /assets/img/photo-f169523041-960.jpg 960w, /assets/img/photo-f169523041.jpg 1280w",
    width: 1280,
    height: 848,
    alt: "Stand-in photo of a presentation to an audience",
    sizes: "(min-width: 640px) 256px, 192px",
  },
};

/* The homepage words (activities, recognised members, partners, ...) used to live here. They are now edited in the
 *  website builder: defaults in lib/site/schema.ts (DEFAULT_SITE), saved copies in the content document. */
