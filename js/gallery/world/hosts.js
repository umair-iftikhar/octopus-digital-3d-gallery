/**
 * HOSTS: the people in the hall and the factory, and the welcome board. They are added after all rooms, because the
 * stored light belongs to exactly this order.
 */
ROOM_BUILDERS.hosts = (kit) => {
  const { world, paints, box, block, clickArea, animations, drawnTexture, picture } = kit;
  const { person, addSpeechBubble, walkingPerson, screenshotFrame } = kit;

  /** The host waves to visitors and asks what they do. */
  const host = (x, z) => {
    const SECONDS_BETWEEN = 14;
    const someone = person("hall", x, z, { skin: 0, shirt: "#0a78b8", longSleeves: true, angle: 0.5 });
    const rightArm = someone.bones.armRight;
    addSpeechBubble(someone);
    let lastGreeting = 0;
    animations.push((time, delta) => {
      if (!world.isRoomVisible("hall")) {
        return;
      }
      someone.updateSpeech(delta);
      someone.animate(time, delta);
      if (!world.camera || !world.visitorWalks) {
        return;
      }
      const { x: visitorX, z: visitorZ } = world.camera.position;
      const distance = Math.hypot(visitorX - x, visitorZ - z);
      if (distance < 6) {
        someone.turnTo(visitorX, visitorZ, delta);
      }
      if (distance < 5 && time - lastGreeting > SECONDS_BETWEEN) {
        lastGreeting = time;
        someone.say("Welcome. What is your role?", 5);
      }
      const secondsAgo = time - lastGreeting;
      const isWaving = distance < 5 && secondsAgo < 2.5;
      rightArm.rotation.z = isWaving ? -2.5 + Math.sin(time * 6) * 0.18 : 0;
    });
    block(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
    const label = "Ask the host for a tour that fits your role";
    clickArea("hall", label, () => PANELS.chooseTour(), x, 1.1, z, 1.1, 2, 1.1);
  };
  host(-3.4, 8.4);

  const guest = { skin: 2, shirt: "#7a4b3a", longSleeves: true };
  walkingPerson("hall", 6, 2, guest, { speed: 0.8, hello: "Try the demos" }, [
    { at: [6.6, -6.2], wait: 7, face: Math.PI / 2 },
    { at: [5.4, 0], wait: 1 },
    { at: [6.6, 6.2], wait: 7, face: Math.PI / 2 },
    { at: [4.6, 3], wait: 1 },
  ]);
  const visitorInBlazer = {
    woman: true,
    hair: "long",
    hairColor: "#1b1412",
    skin: 3,
    shirt: "#7b2f3b",
    pants: "#1f2530",
    suit: true,
  };
  walkingPerson("hall", -6, -4, visitorInBlazer, { speed: 0.8, hello: "Hello" }, [
    { at: [-6.6, -10.6], wait: 8, face: -Math.PI / 2 },
    { at: [-5.2, -3], wait: 1 },
    { at: [-6.6, -6.2], wait: 6, face: -Math.PI / 2 },
  ]);
  const operator = { tablet: true, helmet: "#f2b51d", vest: true, shirt: "#2f5f8a", skin: 1 };
  walkingPerson("factory", 24, 1, operator, { hello: "The dashboard found this stop" }, [
    { at: [17.6, 3], wait: 5, face: 0 },
    { at: [25, 3.6], wait: 6, face: 0 },
    { at: [31, 3.6], wait: 5, face: 0 },
    { at: [27, 0.6], wait: 1 },
  ]);
  const technician = { helmet: "#ffffff", vest: true, shirt: "#3a5a44", skin: 0 };
  walkingPerson("factory", 20, -3.6, technician, { hello: "Checking the pump" }, [
    { at: [17.8, -5.4], wait: 7, face: Math.PI },
    { at: [24, -4.2], wait: 1 },
    { at: [28, -11], wait: 5, face: Math.PI },
    { at: [23, -6], wait: 1 },
  ]);

  /* ---------- welcome board ---------- */

  world.welcomeTexture = drawnTexture(1024, 768, WALL_SCREENS.welcome);
  box(2.2, 1.7, 0.08, paints.dark, 3.7, 1.75, 8.2);
  box(0.1, 0.95, 0.1, paints.darkSteel, 2.9, 0.47, 8.2);
  box(0.1, 0.95, 0.1, paints.darkSteel, 4.5, 0.47, 8.2);
  picture(2.08, 1.56, world.welcomeTexture, 3.7, 1.75, 8.25);
  block(2.6, 4.8, 8, 8.4);
  clickArea("hall", "My list", () => PANELS.myList(), 3.7, 1.6, 8.5, 2.2, 2, 0.8);
  screenshotFrame("office", "omnichat", 0, 10.2, 1.9, -24, Math.PI / 2, 2.6);
};
