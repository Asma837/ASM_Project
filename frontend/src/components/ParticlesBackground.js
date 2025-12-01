// src/components/ParticlesBackground.js
import React from "react";
import Particles from "react-tsparticles";
import { loadFull } from "tsparticles";

function ParticlesBackground() {
  const particlesInit = async (engine) => {
    await loadFull(engine);
  };

  return (
    <Particles
      id="tsparticles"
      init={particlesInit}
      className="particles"
      options={{
        fullScreen: {
          enable: true, // On le gère avec CSS
        },
        particles: {
          number: {
            value: 80,
            density: {
              enable: true,
              value_area: 800,
            },
          },
          color: {
            value: "#00ddff",
          },
          shape: {
            type: "circle",
          },
          opacity: {
            value: 0.5,
          },
          size: {
            value: 3,
          },
          move: {
            enable: true,
            speed: 1,
            outModes: "bounce",
          },
          interactivity: {
            events:{
              onHover: { 
                enable: true,
                mode: "repulse"
              },
              resize: true
            },
            modes: {
              repulse: {distance: 100}
            }
          },
        },
        background: {
          color: {
            value: "#0a0f1c",
          },
        },
      }}
    />
  );
}

export default ParticlesBackground;
