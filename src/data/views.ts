// Camera hints per muscle. az: degrees around the vertical axis
// (0 = front of body, 90 = body's left side (+X), 180 = back).
// el: elevation in degrees (positive = looking down from above).
// `whole: true` frames both sides (midline / wide muscles); otherwise the
// camera frames only the left-side (+X) copy, which is closer and clearer.
export interface ViewHint {
  az: number
  el?: number
  whole?: boolean
  /** Distance multiplier (>1 = further away). */
  zoom?: number
}

export const VIEWS: Record<string, ViewHint> = {
  pec_major_sternal: { az: 15, el: 5, whole: true },
  pec_major_clavicular: { az: 15, el: 10, whole: true },
  pec_minor: { az: 25, el: 10 },
  serratus_anterior: { az: 70, el: 5 },
  latissimus_dorsi: { az: 160, el: 0, whole: true },
  deltoid_lateral: { az: 90, el: 5 },
  deltoid_anterior: { az: 35, el: 5 },
  deltoid_posterior: { az: 150, el: 5 },
  supraspinatus: { az: 170, el: 45 },
  infraspinatus: { az: 170, el: 5 },
  teres_minor: { az: 160, el: 0 },
  subscapularis: { az: 20, el: 5 },
  teres_major: { az: 160, el: 0 },
  trapezius_upper: { az: 165, el: 15, whole: true },
  trapezius_middle: { az: 180, el: 5, whole: true },
  trapezius_lower: { az: 180, el: 0, whole: true },
  rhomboids: { az: 180, el: 5, whole: true },
  erector_spinae: { az: 180, el: 0, whole: true, zoom: 0.9 },
  levator_scapulae: { az: 135, el: 10 },
  quadratus_lumborum: { az: 180, el: 0, whole: true },
  biceps_brachii: { az: 30, el: 0 },
  brachialis: { az: 70, el: 0 },
  coracobrachialis: { az: 30, el: -10 },
  triceps_brachii: { az: 150, el: 0 },
  brachioradialis: { az: 50, el: 0 },
  wrist_flexors: { az: 20, el: 0 },
  wrist_extensors: { az: 140, el: 0 },
  rectus_abdominis: { az: 0, el: 0, whole: true },
  external_oblique: { az: 45, el: 0 },
  internal_oblique: { az: 45, el: 0 },
  transversus_abdominis: { az: 30, el: 0, whole: true },
  gluteus_maximus: { az: 180, el: 0, whole: true },
  gluteus_medius: { az: 120, el: 5 },
  gluteus_minimus: { az: 110, el: 5 },
  tensor_fasciae_latae: { az: 60, el: 0 },
  iliopsoas: { az: 10, el: 5, whole: true },
  piriformis: { az: 170, el: 10 },
  rectus_femoris: { az: 15, el: 0 },
  vastus_lateralis: { az: 70, el: 0 },
  vastus_medialis: { az: -20, el: 0 },
  vastus_intermedius: { az: 20, el: 0 },
  biceps_femoris: { az: 160, el: 0 },
  semitendinosus: { az: 195, el: 0 },
  semimembranosus: { az: 200, el: 0 },
  adductor_magnus: { az: -40, el: 0 },
  adductor_longus: { az: -25, el: 0 },
  adductor_brevis: { az: -25, el: 0 },
  gracilis: { az: -45, el: 0 },
  pectineus: { az: -10, el: 5 },
  sartorius: { az: 10, el: 0 },
  gastrocnemius: { az: 165, el: 0 },
  soleus: { az: 135, el: 0 },
  tibialis_anterior: { az: 25, el: 0 },
  fibularis: { az: 90, el: 0 },
  sternocleidomastoid: { az: 40, el: 5 },
  splenius: { az: 165, el: 10, whole: true },
}
