import React from 'react';

export type LedEffectPhase = 'idle' | 'ignition' | 'active';

interface HiluxHeadlightLedLayerProps {
  phase: LedEffectPhase;
  triggerKey: number;
  engineRunning: boolean;
  hazardLightsOn?: boolean;
  hazardBlinkOn?: boolean;
  angleDeg?: number;
}

/**
 * Compositor-friendly (transform/opacity/blend-mode only, zero heavy blur)
 * dynamic LED headlight, DRL, fog light, hazard flasher, and taillight effect layer
 * calibrated across all 8 360° camera angles of the Toyota Hilux SRV 2013.
 */
export const HiluxHeadlightLedLayer: React.FC<HiluxHeadlightLedLayerProps> = ({
  phase,
  triggerKey,
  engineRunning,
  hazardLightsOn = false,
  hazardBlinkOn = false,
  angleDeg = 315,
}) => {
  const isIgnition = phase === 'ignition';
  const isActive = phase === 'active';
  const isFullIntensity = isIgnition || isActive;

  if (!engineRunning && !isFullIntensity && !hazardLightsOn) return null;

  // Normalize to closest 45° canonical keyframe (0, 45, 90, 135, 180, 225, 270, 315)
  const norm = ((angleDeg % 360) + 360) % 360;
  const snapped = (Math.round(norm / 45) * 45) % 360;

  // Special multi-angle overlays for views other than the classic 315° hero angle
  if (snapped !== 315) {
    const isFront = snapped === 0;
    const isFrontRight = snapped === 45;
    const isRightSide = snapped === 90;
    const isRearRight = snapped === 135;
    const isRear = snapped === 180;
    const isRearLeft = snapped === 225;
    const isLeftSide = snapped === 270;

    return (
      <div
        className="pointer-events-none absolute inset-0 overflow-visible z-20"
        style={{ mixBlendMode: 'screen' }}
        aria-hidden="true"
      >
        {/* STRAIGHT FRONT (0°) */}
        {isFront && (
          <>
            {isFullIntensity && (
              <>
                <div
                  className="absolute rounded-full"
                  style={{
                    left: '23.5%',
                    top: '42%',
                    width: '14%',
                    height: '14%',
                    background:
                      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(210,238,255,0.8) 38%, rgba(145,205,255,0) 78%)',
                  }}
                />
                <div
                  className="absolute rounded-full"
                  style={{
                    left: '62.5%',
                    top: '42%',
                    width: '14%',
                    height: '14%',
                    background:
                      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(210,238,255,0.8) 38%, rgba(145,205,255,0) 78%)',
                  }}
                />
                <div
                  className="absolute"
                  style={{
                    left: '12%',
                    top: '47.5%',
                    width: '76%',
                    height: '2.2%',
                    background:
                      'linear-gradient(90deg, rgba(165,215,255,0) 0%, rgba(255,255,255,0.92) 26%, rgba(215,240,255,0.35) 50%, rgba(255,255,255,0.92) 74%, rgba(165,215,255,0) 100%)',
                  }}
                />
              </>
            )}
            {hazardLightsOn && (
              <div
                className="absolute inset-0 transition-opacity duration-75"
                style={{ opacity: hazardBlinkOn ? 1 : 0.06 }}
              >
                {[
                  { left: '21.5%', top: '42%', w: '12%', h: '13%' },
                  { left: '66.5%', top: '42%', w: '12%', h: '13%' },
                  { left: '20.5%', top: '31.5%', w: '7%', h: '7%' },
                  { left: '72.5%', top: '31.5%', w: '7%', h: '7%' },
                ].map((pt, idx) => (
                  <div
                    key={idx}
                    className="absolute rounded-full"
                    style={{
                      left: pt.left,
                      top: pt.top,
                      width: pt.w,
                      height: pt.h,
                      background:
                        'radial-gradient(circle, rgba(255,240,175,1) 0%, rgba(255,162,18,0.92) 38%, rgba(255,105,0,0) 82%)',
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* FRONT-RIGHT 3/4 (45°) — mirror of 315° */}
        {isFrontRight && (
          <>
            {isFullIntensity && (
              <>
                <div
                  className="absolute rounded-full"
                  style={{
                    left: '68%',
                    top: '42%',
                    width: '13%',
                    height: '14%',
                    background:
                      'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(215,238,255,0.82) 36%, rgba(145,205,255,0) 78%)',
                  }}
                />
                <div
                  className="absolute rounded-full"
                  style={{
                    left: '86%',
                    top: '43%',
                    width: '9%',
                    height: '11%',
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(215,238,255,0.68) 38%, rgba(145,205,255,0) 78%)',
                  }}
                />
                <div
                  className="absolute"
                  style={{
                    left: '52%',
                    top: '47.5%',
                    width: '48%',
                    height: '2.2%',
                    background:
                      'linear-gradient(90deg, rgba(165,215,255,0) 0%, rgba(255,255,255,0.95) 48%, rgba(165,215,255,0) 100%)',
                  }}
                />
              </>
            )}
            {hazardLightsOn && (
              <div
                className="absolute inset-0 transition-opacity duration-75"
                style={{ opacity: hazardBlinkOn ? 1 : 0.06 }}
              >
                {[
                  { left: '66%', top: '42%', w: '13%', h: '14%' },
                  { left: '85%', top: '42.5%', w: '10%', h: '12%' },
                  { left: '44%', top: '34.5%', w: '8%', h: '8%' },
                  { left: '3%', top: '42%', w: '8%', h: '12%' },
                ].map((pt, idx) => (
                  <div
                    key={idx}
                    className="absolute rounded-full"
                    style={{
                      left: pt.left,
                      top: pt.top,
                      width: pt.w,
                      height: pt.h,
                      background:
                        'radial-gradient(circle, rgba(255,240,175,1) 0%, rgba(255,165,18,0.92) 38%, rgba(255,105,0,0) 82%)',
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* RIGHT / LEFT SIDE PROFILES (90° / 270°) */}
        {(isRightSide || isLeftSide) && (
          <>
            {isFullIntensity && (
              <>
                <div
                  className="absolute rounded-full"
                  style={{
                    left: isRightSide ? '85%' : '5%',
                    top: '43%',
                    width: '10%',
                    height: '12%',
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(205,235,255,0.6) 44%, rgba(145,205,255,0) 80%)',
                  }}
                />
                <div
                  className="absolute rounded-full"
                  style={{
                    left: isRightSide ? '2%' : '90%',
                    top: '41%',
                    width: '8%',
                    height: '13%',
                    background:
                      'radial-gradient(circle, rgba(255,60,72,0.95) 0%, rgba(235,10,30,0.45) 52%, rgba(235,10,30,0) 84%)',
                  }}
                />
              </>
            )}
            {hazardLightsOn && (
              <div
                className="absolute inset-0 transition-opacity duration-75"
                style={{ opacity: hazardBlinkOn ? 1 : 0.06 }}
              >
                {[
                  { left: isRightSide ? '86%' : '5%', top: '43%', w: '10%', h: '12%' },
                  { left: isRightSide ? '62%' : '30%', top: '34.5%', w: '7.5%', h: '7.5%' },
                  { left: isRightSide ? '2%' : '90%', top: '42%', w: '9%', h: '12%' },
                ].map((pt, idx) => (
                  <div
                    key={idx}
                    className="absolute rounded-full"
                    style={{
                      left: pt.left,
                      top: pt.top,
                      width: pt.w,
                      height: pt.h,
                      background:
                        'radial-gradient(circle, rgba(255,240,175,1) 0%, rgba(255,162,18,0.92) 38%, rgba(255,105,0,0) 82%)',
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* REAR-RIGHT 3/4 (135°) & REAR-LEFT 3/4 (225°) */}
        {(isRearRight || isRearLeft) && (
          <>
            {isFullIntensity && (
              <>
                <div
                  className="absolute rounded-full"
                  style={{
                    left: isRearRight ? '32%' : '58%',
                    top: '45%',
                    width: '11%',
                    height: '16%',
                    background:
                      'radial-gradient(circle, rgba(255,70,82,0.96) 0%, rgba(235,10,30,0.55) 48%, rgba(235,10,30,0) 84%)',
                  }}
                />
                <div
                  className="absolute rounded-full"
                  style={{
                    left: isRearRight ? '4%' : '88%',
                    top: '44%',
                    width: '9%',
                    height: '14%',
                    background:
                      'radial-gradient(circle, rgba(255,70,82,0.92) 0%, rgba(235,10,30,0.48) 48%, rgba(235,10,30,0) 84%)',
                  }}
                />
              </>
            )}
            {hazardLightsOn && (
              <div
                className="absolute inset-0 transition-opacity duration-75"
                style={{ opacity: hazardBlinkOn ? 1 : 0.06 }}
              >
                {[
                  { left: isRearRight ? '32%' : '57%', top: '48%', w: '11%', h: '14%' },
                  { left: isRearRight ? '4%' : '87%', top: '47%', w: '9%', h: '13%' },
                  { left: isRearRight ? '80%' : '13%', top: '34%', w: '7%', h: '7%' },
                ].map((pt, idx) => (
                  <div
                    key={idx}
                    className="absolute rounded-full"
                    style={{
                      left: pt.left,
                      top: pt.top,
                      width: pt.w,
                      height: pt.h,
                      background:
                        'radial-gradient(circle, rgba(255,240,175,1) 0%, rgba(255,162,18,0.92) 38%, rgba(255,105,0,0) 82%)',
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* STRAIGHT REAR (180°) */}
        {isRear && (
          <>
            {isFullIntensity && (
              <>
                <div
                  className="absolute rounded-full"
                  style={{
                    left: '19%',
                    top: '40%',
                    width: '12%',
                    height: '18%',
                    background:
                      'radial-gradient(circle, rgba(255,70,82,0.98) 0%, rgba(235,10,30,0.58) 46%, rgba(235,10,30,0) 84%)',
                  }}
                />
                <div
                  className="absolute rounded-full"
                  style={{
                    left: '69%',
                    top: '40%',
                    width: '12%',
                    height: '18%',
                    background:
                      'radial-gradient(circle, rgba(255,70,82,0.98) 0%, rgba(235,10,30,0.58) 46%, rgba(235,10,30,0) 84%)',
                  }}
                />
              </>
            )}
            {hazardLightsOn && (
              <div
                className="absolute inset-0 transition-opacity duration-75"
                style={{ opacity: hazardBlinkOn ? 1 : 0.06 }}
              >
                {[
                  { left: '19.5%', top: '45%', w: '12%', h: '14%' },
                  { left: '68.5%', top: '45%', w: '12%', h: '14%' },
                ].map((pt, idx) => (
                  <div
                    key={idx}
                    className="absolute rounded-full"
                    style={{
                      left: pt.left,
                      top: pt.top,
                      width: pt.w,
                      height: pt.h,
                      background:
                        'radial-gradient(circle, rgba(255,240,175,1) 0%, rgba(255,162,18,0.92) 38%, rgba(255,105,0,0) 82%)',
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-visible z-20"
      style={{ mixBlendMode: 'screen' }}
      aria-hidden="true"
    >
      {/* Keyed LED Headlight / DRL Sub-layer (re-triggers smoothly on phase/triggerKey change) */}
      {(engineRunning || isFullIntensity) && (
        <div
          key={`hilux-led-${phase}-${triggerKey}`}
          className="absolute inset-0 overflow-visible"
        >
          {/* Subtle 6500K Daytime Running Light (DRL) brows alive whenever engine is running */}
          <div
            className={`absolute ${isIgnition ? 'animate-led-ignition' : 'animate-led-drl-breathe'}`}
            style={{
              left: '15.5%',
              top: '44.5%',
              width: '11.5%',
              height: '3.2%',
              transform: 'rotate(-7deg)',
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.98) 0%, rgba(205,235,255,0.85) 68%, rgba(205,235,255,0) 100%)',
            }}
          />
          <div
            className={`absolute ${isIgnition ? 'animate-led-ignition' : 'animate-led-drl-breathe'}`}
            style={{
              left: '6.8%',
              top: '44.8%',
              width: '4.6%',
              height: '2.8%',
              transform: 'rotate(-4deg)',
              background:
                'linear-gradient(90deg, rgba(205,235,255,0) 0%, rgba(255,255,255,0.95) 60%, rgba(205,235,255,0.2) 100%)',
            }}
          />

          {/* Dynamic Ignition Welcome Sweep / Full High-Beam LED Projection */}
          {isFullIntensity && (
            <>
              {/* Volumetric Angled Forward Headlight Beam Cone (Main Near Headlight) */}
              <div
                className={`absolute ${isIgnition ? 'animate-led-beam-ignition' : 'animate-led-beam-active'}`}
                style={{
                  left: '-24%',
                  top: '36%',
                  width: '48%',
                  height: '36%',
                  background:
                    'linear-gradient(258deg, rgba(235,246,255,0.72) 0%, rgba(185,222,255,0.34) 44%, rgba(160,210,255,0) 100%)',
                  clipPath: 'polygon(94% 24%, 0% 4%, 0% 96%, 94% 46%)',
                }}
              />

              {/* Secondary Far Headlight Forward Beam Cone */}
              <div
                className={`absolute ${isIgnition ? 'animate-led-beam-ignition' : 'animate-led-beam-active'}`}
                style={{
                  left: '-28%',
                  top: '38%',
                  width: '39%',
                  height: '30%',
                  background:
                    'linear-gradient(260deg, rgba(225,242,255,0.58) 0%, rgba(180,218,255,0.22) 48%, rgba(180,218,255,0) 100%)',
                  clipPath: 'polygon(96% 24%, 0% 10%, 0% 92%, 96% 48%)',
                }}
              />

              {/* Main Near Headlight 6500K LED Projector Core */}
              <div
                className={`absolute rounded-full ${isIgnition ? 'animate-led-ignition' : ''}`}
                style={{
                  left: '14.5%',
                  top: '41.5%',
                  width: '13%',
                  height: '14%',
                  background:
                    'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(215,238,255,0.82) 32%, rgba(145,205,255,0.24) 62%, rgba(145,205,255,0) 80%)',
                }}
              />

              {/* Far Left Headlight 6500K LED Projector Core */}
              <div
                className={`absolute rounded-full ${isIgnition ? 'animate-led-ignition' : ''}`}
                style={{
                  left: '4.5%',
                  top: '42%',
                  width: '9%',
                  height: '11%',
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(215,238,255,0.72) 35%, rgba(145,205,255,0) 76%)',
                }}
              />

              {/* Crisp Horizontal Anamorphic LED Lens Flare Streak */}
              <div
                className={`absolute ${isIgnition ? 'animate-led-flare-ignition' : 'animate-led-drl-breathe'}`}
                style={{
                  left: '-4%',
                  top: '46.8%',
                  width: '48%',
                  height: '2.2%',
                  background:
                    'linear-gradient(90deg, rgba(165,215,255,0) 0%, rgba(215,240,255,0.75) 30%, rgba(255,255,255,0.98) 52%, rgba(215,240,255,0.5) 75%, rgba(165,215,255,0) 100%)',
                }}
              />

              {/* Lower Bumper Fog Light Glow (Warm-White 4300K LED) */}
              <div
                className={`absolute rounded-full ${isIgnition ? 'animate-led-fog-ignition' : ''}`}
                style={{
                  left: '14.5%',
                  top: '53.5%',
                  width: '9.5%',
                  height: '10%',
                  background:
                    'radial-gradient(circle, rgba(255,252,235,0.96) 0%, rgba(255,236,188,0.52) 45%, rgba(255,220,140,0) 78%)',
                }}
              />

              {/* Side Mirror Amber Turn-Signal Welcome Blink on Ignition (when hazard is off) */}
              {isIgnition && !hazardLightsOn && (
                <div
                  className="absolute rounded-full animate-led-turn-blink"
                  style={{
                    left: '42.8%',
                    top: '36.2%',
                    width: '5.5%',
                    height: '5.5%',
                    background:
                      'radial-gradient(circle, rgba(255,215,110,1) 0%, rgba(255,145,20,0.75) 45%, rgba(255,120,0,0) 80%)',
                  }}
                />
              )}

              {/* Rear Red LED Taillight Ignition Glow */}
              <div
                className={`absolute rounded-full ${isIgnition ? 'animate-led-ignition' : ''}`}
                style={{
                  left: '90.5%',
                  top: '41.5%',
                  width: '7%',
                  height: '11%',
                  background:
                    'radial-gradient(circle, rgba(255,60,72,0.92) 0%, rgba(235,10,30,0.45) 52%, rgba(235,10,30,0) 82%)',
                }}
              />

              {/* Ground Light Pool Reflection in front of Front Wheels */}
              <div
                className={`absolute rounded-full ${isIgnition ? 'animate-led-beam-ignition' : 'animate-led-beam-active'}`}
                style={{
                  left: '-10%',
                  top: '68%',
                  width: '36%',
                  height: '16%',
                  background:
                    'radial-gradient(ellipse, rgba(205,232,255,0.28) 0%, rgba(160,205,255,0.08) 55%, rgba(160,205,255,0) 80%)',
                }}
              />
            </>
          )}
        </div>
      )}

      {/* Synchronized Amber Hazard Flashers (Pisca-Alerta Hilux SRV 2013) */}
      {hazardLightsOn && (
        <div
          className="absolute inset-0 overflow-visible transition-opacity duration-75"
          style={{ opacity: hazardBlinkOn ? 1 : 0.06 }}
        >
          {/* Near Front Amber Turn Signal Core + Bloom */}
          <div
            className="absolute rounded-full"
            style={{
              left: '18.5%',
              top: '41.5%',
              width: '13.5%',
              height: '15%',
              background:
                'radial-gradient(circle, rgba(255,240,175,1) 0%, rgba(255,168,20,0.92) 34%, rgba(255,112,0,0.38) 65%, rgba(255,95,0,0) 84%)',
            }}
          />

          {/* Far Left Front Amber Turn Signal Core */}
          <div
            className="absolute rounded-full"
            style={{
              left: '2.8%',
              top: '41.8%',
              width: '11%',
              height: '13.5%',
              background:
                'radial-gradient(circle, rgba(255,236,165,1) 0%, rgba(255,158,15,0.88) 38%, rgba(255,105,0,0.3) 68%, rgba(255,90,0,0) 85%)',
            }}
          />

          {/* Side Mirror Integrated Amber LED Repeater */}
          <div
            className="absolute rounded-full"
            style={{
              left: '41.6%',
              top: '34.4%',
              width: '8%',
              height: '8.2%',
              background:
                'radial-gradient(circle, rgba(255,242,185,1) 0%, rgba(255,165,18,0.92) 40%, rgba(255,110,0,0.35) 70%, rgba(255,90,0,0) 86%)',
            }}
          />

          {/* Rear Taillight Amber Hazard Signal */}
          <div
            className="absolute rounded-full"
            style={{
              left: '88.5%',
              top: '41%',
              width: '10.5%',
              height: '14.5%',
              background:
                'radial-gradient(circle, rgba(255,235,160,1) 0%, rgba(255,155,16,0.9) 38%, rgba(255,100,0,0.35) 68%, rgba(255,85,0,0) 85%)',
            }}
          />

          {/* Horizontal Amber Flare Streak Across Front Bumper */}
          <div
            className="absolute"
            style={{
              left: '-6%',
              top: '47.5%',
              width: '44%',
              height: '2.4%',
              background:
                'linear-gradient(90deg, rgba(255,140,0,0) 0%, rgba(255,175,30,0.68) 35%, rgba(255,235,160,0.95) 62%, rgba(255,145,10,0) 100%)',
            }}
          />

          {/* Warm Amber Hazard Reflection Pool on Floor */}
          <div
            className="absolute rounded-full"
            style={{
              left: '-4%',
              top: '67%',
              width: '40%',
              height: '18%',
              background:
                'radial-gradient(ellipse, rgba(255,160,20,0.34) 0%, rgba(255,120,0,0.12) 55%, rgba(255,100,0,0) 82%)',
            }}
          />
          <div
            className="absolute rounded-full"
            style={{
              left: '74%',
              top: '67%',
              width: '28%',
              height: '16%',
              background:
                'radial-gradient(ellipse, rgba(255,145,15,0.28) 0%, rgba(255,105,0,0.08) 55%, rgba(255,95,0,0) 82%)',
            }}
          />
        </div>
      )}
    </div>
  );
};
