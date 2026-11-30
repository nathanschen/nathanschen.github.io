---
home_title: "Zarlab"
home_subtitle: "Computer vision for laboratory automation"
---

<!-- content: zarlab-01 -->
# Zarlab
<!-- /content -->

<!-- content: zarlab-02 -->
Computer vision for laboratory automation
<!-- /content -->

<!-- content: zarlab-03 -->
- [Read the paper](https://arxiv.org/abs/2610.02668)
- [Watch our demo](https://youtu.be/2uhUXwGiP90)
<!-- /content -->

<!-- content: zarlab-04 -->
## Checking the setup before the run
<!-- /content -->

<!-- content: zarlab-05 -->
At UCLA’s Zarlab and SwabSeq, I worked on a vision system that helps researchers check the physical setup of an automated liquid handler against an experiment’s protocol. A misplaced plate or missing tip rack can undermine a run before it starts.
<!-- /content -->

<!-- content: zarlab-06 -->
Our Labware Setup Checker uses an external webcam and a browser interface to identify labware on an Opentrons Flex. It reports the observed deck state without modifying the robot’s hardware or firmware. This collaborative work culminated in our 2026 preprint, [A Passive AI System for Verifying Physical State on Automated Liquid Handlers](https://arxiv.org/abs/2610.02668).
<!-- /content -->

<!-- content: zarlab-07 -->
[![Labware Setup Checker interface with annotated camera feed, status updates, detection logs, and predicted protocol](../assets/images/zarlab/checker-interface.jpg)](../assets/images/zarlab/checker-interface.jpg)

*The browser interface brings the camera feed, detection logs, and protocol reference into one view.*
<!-- /content -->

<!-- content: zarlab-08 -->
## My contribution
<!-- /content -->

<!-- content: zarlab-09 -->
My work connected model development with a tool researchers could use in the lab. I contributed across perception, application development, retraining, and protocol handling:
<!-- /content -->

<!-- content: zarlab-10 -->
- **Perception and training.** I collected and annotated training images, migrated the segmentation workflow, implemented masked labware crops, and tested model alternatives.
- **Application and deployment.** I worked on the web application and cloud deployment, including camera input, protocol selection, image storage, and the browser-to-backend workflow. I also scripted and filmed the project demo.
- **Retraining workflow.** I developed the pipeline for converting captured images into training datasets, exporting model metrics, and updating the application’s model weights.
- **Protocol handling.** I worked on extracting expected deck setups from Python protocols, progressing from early parsing experiments to simulator-based extraction in follow-on development.
<!-- /content -->

<!-- content: zarlab-11 -->
[![Diagram of user, browser, and backend interactions from session creation through analysis and session release](../assets/images/zarlab/application-flow.jpg)](../assets/images/zarlab/application-flow.jpg)

*Application flow: capture, analysis, protocol matching, logs, and session management. Team manuscript figure.*
<!-- /content -->

<!-- content: zarlab-12 -->
## From camera frame to checked deck
<!-- /content -->

<!-- content: zarlab-13 -->
The vision pipeline segments the deck, corrects slot assignments against its geometry, classifies masked labware crops, and compares the resulting layout with a protocol reference. The interface distinguishes a correct setup from missing, misplaced, or unexpected labware.
<!-- /content -->

<!-- content: zarlab-14 -->
Keeping slot location separate from labware identity lets the checker ask both “what is here?” and “does it belong here?”
<!-- /content -->

<!-- content: zarlab-15 -->
[![Camera image of an Opentrons Flex deck before verification](../assets/images/zarlab/deck-before-verification.jpg)](../assets/images/zarlab/deck-before-verification.jpg)

*The camera sees the physical deck.*

[![Annotated deck with green correct states and colored setup mismatches](../assets/images/zarlab/verified-deck.jpg)](../assets/images/zarlab/verified-deck.jpg)

*The checker returns slot-level labels and highlights mismatches.*
<!-- /content -->

<!-- content: zarlab-16 -->
## Results reported in the paper
<!-- /content -->

<!-- content: zarlab-17 -->
The team evaluated slot assignment, labware classification, and verification latency. The results below distinguish agreement with a protocol reference from held-out model validation.
<!-- /content -->

<!-- content: zarlab-18 -->
**Evaluation of the Labware Setup Checker**

| Measure | Result |
| --- | --- |
| Slot assignment under partial occlusion | 6,720 / 6,720 correct across 480 frames |
| Camera and lighting variation | 100% slot assignment; 97.73% agreement with the protocol reference across 154 frames |
| Completed plate-and-base assembly | Recognized in all 29 frames before robot motion |
| Held-out classifier validation | 99.2% top-1 accuracy across 17 classes |
| Local verification, CPU only | 2.10 seconds median |
| AWS deployment, end to end | 4.24 seconds median from frame capture to received result |
<!-- /content -->

<!-- content: zarlab-19 -->
Source: [Qiu et al., arXiv:2610.02668 (2026)](https://arxiv.org/abs/2610.02668). The camera-and-lighting agreement test covered three camera positions and two lighting conditions.
<!-- /content -->

<!-- content: zarlab-20 -->
[![Annotated Flex deck from an alternate camera position](../assets/images/zarlab/camera-view-one.jpg)](../assets/images/zarlab/camera-view-one.jpg)

*Alternate camera viewpoint used to examine robustness.*

[![Annotated Flex deck from another camera position](../assets/images/zarlab/camera-view-two.jpg)](../assets/images/zarlab/camera-view-two.jpg)

*The same deck viewed from a different angle.*
<!-- /content -->

<!-- content: zarlab-21 -->
## A repeatable path from data to deployment
<!-- /content -->

<!-- content: zarlab-22 -->
The project code includes a workflow for turning stored camera captures into annotated segmentation datasets and labware classification crops. Training scripts export model weights and paper-ready metrics, helping make retraining and evaluation repeatable as the dataset grows.
<!-- /content -->

<!-- content: zarlab-23 -->
The application pairs a React frontend with a Python FastAPI backend. The deployed workflow uses containerized services and cloud storage; the operator reviews the returned deck state in the browser.
<!-- /content -->

<!-- content: zarlab-24 -->
[![Diagram of camera capture, segmentation, geometric slot correction, classification, protocol matching, and interface output](../assets/images/zarlab/vision-pipeline.jpg)](../assets/images/zarlab/vision-pipeline.jpg)

*The team’s vision and protocol-matching pipeline.*
<!-- /content -->

<!-- content: zarlab-25 -->
## Continued work: protocol-derived setups and retraining workflow
<!-- /content -->

<!-- content: zarlab-26 -->
This work is produced after the results reported in the paper. I addressed efficiency improvements in extracting setups from protocols and retraining the segmentation and classification models.
<!-- /content -->

<!-- content: zarlab-27 -->
After the paper’s reference-library approach, my continued work moved toward generating deck states from the protocols themselves for  checking labware deck state while a protocol is running. I made an extractor that uses the official Opentrons simulator to record labware and module states, with subsequent changes as a protocol progresses.

I also built a more repeatable path from deployed image capture to model retraining. I refactored AWS S3 storage to save each training sample as a full-frame image, classification crops, and a JSON manifest containing labels and metadata. Hash-based indexing prevents duplicate frames from entering the collection. I created shell scripts for the workflow and a converter that reads these manifests to produce separate segmentation and classification datasets with train, validation, and test splits. Processed batches move from the incoming queue into dated S3 archives, keeping them available without mixing them into the next batch.

I integrated these exports with separate Roboflow projects for segmentation and classification. After annotation review and correction in Roboflow, the team can create a versioned dataset with selected augmentations and pass its version number to training scripts that automatically download the data. 

This sped up the routine work necessary to incorporate new labware, lighting conditions, and other edge cases into the training data, making our system more robust.
<!-- /content -->

<!-- content: zarlab-retraining-photo -->
![Project team beside the Labware Setup Checker research poster](../assets/images/zarlab/research-poster-team.jpg)
<!-- /content -->

<!-- content: zarlab-28 -->
## Scope and future work
<!-- /content -->

<!-- content: zarlab-29 -->
The checker provides an independent pre-run setup review while the operator retains control of the robot. The study covered a limited set of workflows in one laboratory. Extending the system to new labware and camera installations requires data collection and validation; measuring liquid volumes and diagnosing pipetting failures remain outside its evaluated scope.
<!-- /content -->

<!-- content: zarlab-30 -->
Project media: team manuscript figures. Research context and final results: [Qiu et al., 2026](https://arxiv.org/abs/2610.02668).
<!-- /content -->
