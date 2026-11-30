---
home_title: "PRForm"
home_subtitle: "Deep learning for viral genomes"
---

<!-- content: prform-01 -->
# PRForm
<!-- /content -->

<!-- content: prform-02 -->
Deep learning for viral genomes
<!-- /content -->

<!-- content: prform-03 -->
Research collaboration · Manuscript draft
<!-- /content -->

<!-- content: prform-04 -->
- [Project code](https://github.com/khoa-yelo/PRForm)
<!-- /content -->

<!-- content: prform-05 -->
## Finding frameshifts in viral genomes
<!-- /content -->

<!-- content: prform-06 -->
Viruses can produce different proteins from the same nucleotide sequence by shifting the ribosome’s reading frame. PRForm is a collaborative deep-learning project that predicts where these programmed ribosomal frameshifts occur directly from viral sequence.
<!-- /content -->

<!-- content: prform-07 -->
I contributed the dataset-construction and annotation workflow behind the project: turning genome downloads, biological annotations, sequence clusters, and taxonomy into data that could support model training and evaluation.
<!-- /content -->

<!-- content: prform-08 -->
## My contribution
<!-- /content -->

<!-- content: prform-09 -->
My project history centers on making heterogeneous biological records consistent, traceable, and reproducible:
<!-- /content -->

<!-- content: prform-10 -->
- **Genome and metadata processing.** I parsed NCBI assembly reports, mapped assemblies to genomic records, and built tables connecting accessions, sequences, and annotations.
- **Frameshift labels.** I extracted ribosomal-slippage annotations from GFF files and corrected frameshift coordinates and direction labels, including strand-specific handling.
- **Clustering and protein context.** I worked on the MMseqs2 clustering workflow and linked slippage sites to protein records so predictions could be examined in a biological context.
- **Reproducible curation.** I consolidated the paper’s data-preparation workflow into documented scripts that generate the joined, model-ready dataset without reopening individual notebooks.
<!-- /content -->

<!-- content: prform-11 -->
[![PRForm dataset workflow linking NCBI inputs, normalized metadata, sequence clusters, annotation features, and a joined model-ready dataset](../assets/images/prform/dataset-workflow.jpg)](../assets/images/prform/dataset-workflow.jpg)

*Data curation workflow from the manuscript draft: source records become derived tables, then a validated join produces the model-ready dataset.*
<!-- /content -->

<!-- content: prform-12 -->
## Learning directly from sequence
<!-- /content -->

<!-- content: prform-13 -->
PRForm’s residual, dilated convolutional network assigns each nucleotide probabilities for three classes: no frameshift, −1 frameshift, and +1 frameshift. Its 10,000-nucleotide receptive field supplies the surrounding sequence context for each prediction.
<!-- /content -->

<!-- content: prform-14 -->
The framework predicts from primary sequence without requiring gene annotation, predefined slippery-site motifs, or explicit RNA-structure prediction at inference time. The research pipeline evaluates detection, localization, and frameshift type separately.
<!-- /content -->

<!-- content: prform-15 -->
[![Draft figure showing PRForm architecture and comparisons with PRFect on independent and genus-held-out evaluation sets](../assets/images/prform/model-and-benchmarks.jpg)](../assets/images/prform/model-and-benchmarks.jpg)

*Draft Figure 1: model architecture and benchmark comparisons. These are team results from the supplied manuscript draft.*
<!-- /content -->

<!-- content: prform-16 -->
## A dataset designed for evaluation
<!-- /content -->

<!-- content: prform-17 -->
The draft training set contains 49,984 curated records: 5,194 with annotated frameshifts and 44,790 without annotated frameshifts, spanning 3,100 genera. The labels are derived from NCBI annotations; an unlabeled record is not proof that frameshifting is absent.
<!-- /content -->

<!-- content: prform-18 -->
To test generalization across related viruses, the manuscript uses five-fold genus-held-out evaluation. Independent evaluation sets exclude overlapping training records. This makes the split strategy and provenance of each label part of the research result.
<!-- /content -->

<!-- content: prform-19 -->
## Results in the manuscript draft
<!-- /content -->

<!-- content: prform-20 -->
On the draft’s independent, positive-only evaluation subsets, PRForm called a higher fraction of records as containing a frameshift than the PRFect baseline. These detection counts are not overall classification accuracy; localization and type prediction are evaluated separately.
<!-- /content -->

<!-- content: prform-21 -->
**Draft Table S1 · positive-only independent subsets**

| Dataset | PRForm calls | PRFect calls |
| --- | --- | --- |
| RECODE | 45 / 99 | 14 / 99 |
| Atkins et al. | 15 / 23 | 5 / 23 |
| Xu et al. | 20 / 39 | 13 / 39 |
| Mikl et al. | 20 / 47 | 5 / 47 |
<!-- /content -->

<!-- content: prform-22 -->
The draft also benchmarks end-to-end analysis of 100 randomly selected viral genomes. The baseline includes its gene-calling stage; PRForm starts from raw FASTA sequence.
<!-- /content -->

<!-- content: prform-23 -->
**Draft Table S3 · end-to-end runtime for 100 genomes**

| Pipeline | Hardware | Runtime |
| --- | --- | --- |
| Genotate + PRFect | 8 Xeon Platinum 8480+ cores | 139.4 minutes |
| PRForm | 8 Xeon Platinum 8480+ cores | 40.3 seconds |
| PRForm | 1 NVIDIA H100 80GB | 4.3 seconds |
<!-- /content -->

<!-- content: prform-24 -->
These results are reported in the supplied draft and may change before publication.
<!-- /content -->

<!-- content: prform-25 -->
## From prediction to biological context
<!-- /content -->

<!-- content: prform-26 -->
A high prediction score identifies a candidate to investigate. The draft examines apparent false positives, existing protein annotations, and potential frameshifted products to distinguish annotation gaps from model errors.
<!-- /content -->

<!-- content: prform-27 -->
The team also applied PRForm to 189,680 draft viral genomes from the MGV database. That analysis groups predictions by viral family and connects candidate sites with protein-function and structural annotations.
<!-- /content -->

<!-- content: prform-28 -->
[![Draft analysis of PRForm scores, confusion matrix, false-positive categories, and an example candidate frameshift](../assets/images/prform/prediction-analysis.jpg)](../assets/images/prform/prediction-analysis.jpg)

*Draft Figure 2: predictions and apparent false positives, including a candidate for further investigation.*

[![Draft PRForm analysis across viral genomes, protein functions, and structural annotation groups](../assets/images/prform/virome-scale-predictions.jpg)](../assets/images/prform/virome-scale-predictions.jpg)

*Draft Figure 3: virome-scale predictions and protein context. Predicted candidates are not experimentally confirmed discoveries.*
<!-- /content -->

<!-- content: prform-29 -->
## Interpreting sequence context
<!-- /content -->

<!-- content: prform-30 -->
The draft uses integrated gradients, motif discovery, and in-silico sequence perturbations to examine which parts of the input influence predictions. These analyses connect model behavior with local sequence signals and the surrounding context.
<!-- /content -->

<!-- content: prform-31 -->
[![Draft interpretation figure combining integrated-gradient profiles, discovered motifs, and in-silico perturbation experiments](../assets/images/prform/model-interpretation.jpg)](../assets/images/prform/model-interpretation.jpg)

*Draft Figure 5: integrated gradients, motif analysis, and in-silico experiments. Interpretation results belong to the collaborative project.*
<!-- /content -->

<!-- content: prform-32 -->
## Scope and next steps
<!-- /content -->

<!-- content: prform-33 -->
PRForm supports computational discovery and prioritization. Its predictions depend on the coverage and quality of the training annotations and require biological follow-up. The draft identifies under-annotation, sequence diversity, and shorter metagenomic contigs as areas for further evaluation.
<!-- /content -->

<!-- content: prform-34 -->
The project repository provides a Python API and command-line interface for FASTA prediction, including record-level summaries and nucleotide-level probability tracks. My contribution focused on the data and annotation foundation that makes this broader workflow possible.
<!-- /content -->

<!-- content: prform-35 -->
Figures and draft results: *MLCB26 - Final Draft.pdf*, supplied project manuscript. Contribution summary: PRForm source code and project history. [View the project repository](https://github.com/khoa-yelo/PRForm).
<!-- /content -->
