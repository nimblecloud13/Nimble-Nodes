# Nimble Middle Pan

![middle-drag over any node](pics/hero.png)

you know when you middle-mouse drag to pan around a workflow and it just... doesn't, because your cursor is over some node's panel? and if the node's big, that's all you can see, so you gotta zoom way out and find a bit of empty canvas to drag on. yeah. this fixes that.

drop one **Nimble Middle Pan** anywhere on the workflow. that's it. middle-drag pans over every node now: text boxes, previews, custom panels, whatever.

<img src="pics/on.png" width="380"> <img src="pics/off.png" width="380">

- bypass or mute it to turn it off. delete it and everything's back to normal
- left click, right click, scroll wheel, typing all work like before
- menus, dialogs, the sidebar and links get left alone
- never gets sent with a run, it's just there
- regular canvas only, nodes 2.0 handles its own

## why it happens

node panels aren't drawn on the canvas, they're html sitting on top of it. so the middle press lands on the panel and never gets to the canvas, which is the thing that actually pans. comfy patches this for its own text boxes and nothing else, and a lot of custom nodes eat the press on top of that.

this grabs the middle press first, before any panel can eat it, and hands it to the canvas the same way comfy does for its own text boxes.

## install

drop the `nimble_middle_pan` folder in `ComfyUI/custom_nodes`, restart comfy, refresh the tab. no requirements.

the theme button pulls from my nimble themes pack if you have it, otherwise it's just the default nimble look.

NimbleCloud13 · nimblecloud13@gmail.com · https://github.com/nimblecloud13
