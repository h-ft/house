# Known issues and recommended improvements

## Milestone limits

- The references informed the lighting, planting and rock detail. The shipped diorama retains the Teras plan and uses real-time lighting. The overview and the cutaway are ready for creative review.
- The property is a single authored scene with a fixed viewing direction. Cutaway exposes the layout from that direction, including rooms that are partially occluded in the exterior view.
- Water uses a still ripple field and a reduced-resolution planar reflection. Glazing uses layered transparency, and small interior lights approximate bounced light. Full light transport and refracted pool caustics are outside this pass.
- On narrow portrait screens the entire island fits within the width, which creates space above and below the model. Pinch or use the zoom buttons to inspect it.
- Browser QA covers Chrome with hardware WebGL and emulated touch. Physical mobile devices and other browser engines still need verification.
- Wall, opening, roof and floor builders accept authored inputs for the demo. Construction will need validation for overlapping openings and wall joins, persistent IDs, and selection against unbatched objects.

## Recommended visual improvements

1. Profile on physical phones and tablets before choosing shadow, foliage and reflection budgets.
2. Refine room-scale indirect light and pool caustics within that budget.
