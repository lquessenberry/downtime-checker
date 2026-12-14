# Mesh messaging: announcement drafts (for Lee's review)

> **DRAFTS. Nothing here has been posted or sent.** Every post and email needs Lee's approval first. Resend stays in dry run. Mesh messaging is Will's feature, still being built, basic version first. Lee clarified (Dec 14, 1:34 PM CT) that it is Meshtastic and MeshCore, using MQTT and related technology to build resilience in the userbase network.

Wording rules used: "coming soon" and "basic version first"; the messages travel through the website (an internet relay), so no "off-grid", "no internet needed" or "RF-only"; no claims about encryption, privacy or range beyond "opt-in" and "location blurred"; no ads in messages; PyrateRadio mentioned where it fits the radio crowd.

**The stack:** Meshtastic and MeshCore radios, linked through MQTT bridges via the site, so meshes that are far apart become one resilient user network. **Messaging angle:** "your mesh, linked to every other Global Status mesh".

**Honesty note:** on Meshtastic's default or public channels the key is published, so messages are effectively public once they reach MQTT. The copy below makes no privacy or encryption claim beyond "opt-in" and "location blurred". Meshtastic's public MQTT etiquette (verified Dec 14, 2026): traffic from the public server is zero-hop and does not spread further through the local mesh, and on the default key the server only shares position packets with imprecise location (10 to 16 bits). Sources: https://meshtastic.org/docs/software/integrations/mqtt/ and https://meshtastic.org/docs/overview/encryption/.

## 1. Site banner

**Text:** Coming soon: mesh messaging. Your mesh, linked to every other Global Status mesh. Turn it on (it's optional). Basic version first.

**Button label:** Learn more

**Short variant:** Coming soon: opt-in mesh messaging, basic version first.

Placement proposal: a slim inline banner on the globe or the mesh view, easy to dismiss, never a modal and never over an ad slot. Will decides where it can go, since he owns the feature.

## 2. Short what's-new post

**Title:** What's new: mesh messaging is coming soon

Right now you can plug in a mesh radio, or use an SDR, and see nearby mesh nodes on the map. Soon you'll also be able to send and receive messages with other people who are using the site at the same time.

It's completely optional. You'll have to turn it on if you want to use it. When it's on, you can type a message and it will go to other people who also have the feature turned on and are connected. Your location will still be blurred, and nothing will be shared unless you choose to.

The plan is to link Meshtastic and MeshCore radios through MQTT bridges via the site, so meshes that are far apart can become one resilient user network: your mesh, linked to every other Global Status mesh. It lets people with mesh devices talk to each other through the website, even if they're not close enough for the radios to reach each other directly. The messages travel through the website, so you need to be online to use it. If you use a default or public channel, treat what you send as public.

We're building the basic version first. We'll post again when it's ready to try.

Radio folks: the PyrateRadio guides in the wiki are still there if you want to dig into the radio side.

## 3. Subscriber email

**Subject:** Coming soon: mesh messaging on Global Status

**Preview text:** Optional and off until you turn it on. Basic version first.

**Body:**

Hi {{ name }},

Breaker one-nine, we've got something on the way.

Right now you can plug in a mesh radio, or use an SDR, and see nearby mesh nodes on the map. Coming soon, you'll also be able to send and receive messages with other people who are using the site at the same time.

Here's how it will work:

- It's completely optional. It's off until you turn it on.
- When it's on, you can type a message and it goes to other people who also have it turned on and are connected.
- Your location stays blurred, and nothing is shared unless you choose to.
- It lets people with mesh devices talk to each other through the website, even if they're not close enough for the radios to reach each other directly.
- The plan is to link Meshtastic and MeshCore radios through MQTT bridges via the site, so meshes that are far apart become one resilient user network: your mesh, linked to every other Global Status mesh.

The messages go through the website, so you'll need to be online. And if you use a default or public channel, treat what you send as public. We're building the basic version first, and we'll let you know when it's ready to try.

Until then, you can keep exploring the mesh node layers on the globe, and the PyrateRadio guides in the wiki.

Thanks for being a subscriber,
Global Status

{{ postal_footer }}
Unsubscribe: {{ unsubscribe_url }}

Notes: goes only to subscribers who opted in to email; dry run only. The merge tokens match the existing funnel templates. The PyrateRadio line is optional and Lee can drop it.

## 4. X posts (each under 280 characters)

**Option A**

Coming soon on Global Status: mesh messaging. Your mesh, linked to every other Global Status mesh. Meshtastic and MeshCore radios, linked through the site. Opt-in, location stays blurred. Basic version first.

**Option B**

Breaker breaker: mesh messaging is coming to Global Status. Your mesh, linked to every other Global Status mesh, so meshes that are far apart can work as one network. Opt in to join. Basic version first. 10-4.

**Option C**

Got a Meshtastic or MeshCore radio? Coming soon: an optional way to link your mesh to other Global Status meshes through the website, using MQTT bridges. Off until you turn it on. Basic version first.

## 5. Short thread option

**1/**
Coming soon on Global Status: mesh messaging. Today you can plug in a mesh radio, or use an SDR, and see nearby mesh nodes on the map. Soon: your mesh, linked to every other Global Status mesh.

**2/**
The plan: Meshtastic and MeshCore radios linked through MQTT bridges via the site, so meshes that are far apart become one resilient user network. It lets people talk through the website even when their radios can't reach each other directly.

**3/**
It's completely optional and off until you turn it on. Your location stays blurred, and nothing is shared unless you choose to. On a default or public channel, treat what you send as public. Basic version first.

## Checklist for Lee

- [ ] Wording is honest about "coming soon" and "basic version first".
- [ ] No claim of off-grid, RF-only, encryption or privacy beyond opt-in and blurred location.
- [ ] Default or public channel messages are treated as public; no privacy or encryption claim beyond what is built.
- [ ] Nothing posted or sent until Lee approves.
- [ ] Confirm with Will that the description still matches the basic version before anything goes out.
