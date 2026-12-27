---
title: "Generative Adversarial Network for Image Synthesis"
valueLine: "A Wasserstein GAN that generates high-resolution synthetic faces to address data scarcity."
themes: ["technical-ai-ml"]
tools: ["python-ml-dl"]
roles: ["data-scientist", "ai-ml-specialist"]
employer: "aihi"
metrics: ["15% stability improvement over baseline GANs", "Training time cut by 40%", "50,000+ images", "90% model efficiency in constrained settings"]
evidence: { type: "none", note: "The work behind these figures was done within the internal systems of the Australian Institute of Health Innovation and on NCI's Gadi supercomputer. Presented through explanation." }
order: 4
---

Designed a Wasserstein GAN in PyTorch to generate high-resolution synthetic facial images from the CelebA dataset, addressing data scarcity for downstream tasks. Built a custom evaluation framework using Frechet Inception Distance to measure synthetic image quality, achieving a 15% stability improvement over baseline GANs.

Optimised the workflow on NCI Gadi HPC, cutting training time by 40% through parallel processing and careful GPU and CPU allocation, and managed datasets of more than 50,000 images across local and cloud storage. Wrote Bash automation for job scheduling and log analysis on Linux clusters to keep the work reproducible, and reached 90% model efficiency in constrained-resource settings using gradient-penalty techniques.
