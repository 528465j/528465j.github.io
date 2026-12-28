---
title: "Image synthesis with a Wasserstein GAN"
kind: models
order: 13
line: "Generate faces to fill a gap in the data, and score how close they come to real ones."
result: "A Wasserstein GAN in PyTorch that generates synthetic faces, for work where real data is scarce."
headline: "Training time cut by 40%"
where: "Australian Institute of Health Innovation"
employer: aihi
tools: ["PyTorch", "NCI Gadi HPC", "Bash"]
stack: ["python-ml-dl"]
themes: ["technical-ai-ml"]
roles: ["data-scientist"]
outcomes: ["Training time cut by 40%", "15% stability improvement over baseline GANs", "50,000+ images", "90% model efficiency in constrained settings"]
demo: wgan
code:
  py: "Checked before this page is published: on every set of points the demo can show, the Python gives the same score, the same count in each group and the same place to stop."
  torch: "The training step behind this demo, not the project’s own code. It ran once, before this page was built, and the demo replays what the models made."
real:
  - t: "Real"
    d: "The Wasserstein GAN in PyTorch, the CelebA faces, the FID evaluation, the Bash jobs on NCI Gadi, and the results above."
  - t: "Made up"
    d: "The ring of points. No faces are shown or made here."
  - t: "Written for this page"
    d: "The two small models, trained from eight random starts each, the SQL, the Python, and the rule that says when to stop."
  - t: "What the demo leaves out"
    d: "In FID, a network called Inception first turns every image into 2,048 numbers. Here each point is just two, so you can see what the score sees."
    paper: false
evidence: { type: "none", note: "The work behind these figures was done within the internal systems of the Australian Institute of Health Innovation and on NCI’s Gadi supercomputer." }
---

I designed a Wasserstein GAN in PyTorch that generates synthetic facial images from the CelebA dataset, to address data scarcity in later work. I built the evaluation around Fréchet Inception Distance, which measures how close the generated images come to real ones. Stability improved by 15% over baseline GANs.

On NCI Gadi, parallel processing and careful GPU and CPU allocation cut training time by 40%. I managed more than 50,000 images across local and cloud storage.

Bash scripts handled job scheduling and log analysis on Linux clusters, which kept the runs reproducible. Gradient-penalty techniques and tuning reached 90% model efficiency in constrained-resource settings.
