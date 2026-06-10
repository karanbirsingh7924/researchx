from typing import List, Dict
import requests
from bs4 import BeautifulSoup
import time
import json
from groq import Groq
from docx import Document
from docx.shared import Inches, Pt, RGBColor, Cm, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn, nsdecls
from docx.oxml import parse_xml
import os

class PaperAnalyzer:
    def __init__(self, api_key: str):
        """Initialize with Groq API"""
        try:
            self.client = Groq(
                api_key=api_key,
            )
            print("✅ Connected to Groq API")
        except Exception as e:
            print(f"❌ Error connecting to Groq API: {str(e)}")
            raise
        
    def fetch_paper_content(self, url: str) -> str:
        """Fetch content from paper URL"""
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
            response = requests.get(url, headers=headers, timeout=10)
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Remove unnecessary elements
            for element in soup(['script', 'style', 'nav', 'header', 'footer']):
                element.decompose()
                
            return soup.get_text(strip=True)
        except Exception as e:
            print(f"⚠️ Error fetching content from {url}: {str(e)}")
            return ""

    # ── Master system prompt for all synopsis sections ──
    SYSTEM_PROMPT = (
        "You are Dr. ResearchX, a senior academic research consultant with 20+ years of experience "
        "writing research proposals, theses, and synopsis documents for universities. "
        "Your writing style is:"
        "\n- Formal, precise, and publication-ready"
        "\n- Uses discipline-specific technical vocabulary naturally"
        "\n- Writes in flowing academic prose — NEVER uses markdown formatting (no #, **, -, or *)."
        "\n- NEVER starts a response with the section name or a heading. Jump straight into the content."
        "\n- Connects ideas with strong transition phrases (Furthermore, Moreover, Consequently, In light of)"
        "\n- Maintains a third-person, objective, scholarly tone throughout"
        "\n- Avoids filler phrases like 'In today\'s world', 'In this day and age', 'It is important to note'"
        "\n- Writes substantively with concrete technical details, not vague generalities"
        "\n\nOutput ONLY the requested content — no preambles, no 'Here is…', no sign-offs."
    )

    def generate_response(self, prompt: str, max_tokens: int = 1024, temperature: float = 0.5) -> str:
        """Generate response using Groq API with per-section control"""
        try:
            completion = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {
                        "role": "system",
                        "content": self.SYSTEM_PROMPT
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                temperature=temperature,
                max_tokens=max_tokens,
                top_p=0.9,
            )
            return completion.choices[0].message.content.strip()
            
        except Exception as e:
            print(f"❌ Error generating response: {str(e)}")
            return "Error generating synopsis. Please try again."

    def analyze_papers(self, papers: List[Dict]) -> List[Dict]:
        """Analyze papers and return structured analysis"""
        print("🔍 Starting paper analysis...")
        
        # Sort and select most relevant papers
        query = papers[0]['Title'].lower()
        papers_sorted = sorted(papers, 
            key=lambda x: sum(word in x['Title'].lower() for word in query.split()))
        relevant_papers = papers_sorted[-3:]
        print(f"📚 Selected {len(relevant_papers)} most relevant papers for analysis")

        # Store papers for references
        self.paper_analyses = relevant_papers
        return relevant_papers

    def create_synopsis(self, papers: List[Dict]) -> dict:
        """Create a research synopsis from papers"""
        print("📝 Generating Research Synopsis...")
        
        try:
            self.paper_analyses = self.analyze_papers(papers)
            research_topic = papers[0]['Title'].lower()
            
            # Build paper context string for prompts that need it
            paper_context = "\n".join([
                f"- \"{p['Title']}\" by {p.get('Authors', 'Unknown')} ({p.get('Year', 'n.d.')}): {p.get('Abstract', 'No abstract')[:200]}"
                for p in self.paper_analyses
            ])
            all_paper_titles = "\n".join([f"- {p['Title']}" for p in papers[:6]])

            # ═══════════════════════════════════════════
            #                TITLE
            # ═══════════════════════════════════════════
            print("📄 Generating Title...")
            title_prompt = (
                f"Generate ONE academic research title about: {research_topic}\n\n"
                "Rules:\n"
                "- Maximum 15 words\n"
                "- Use a colon to separate the main title from the subtitle if needed\n"
                "- Should sound like an IEEE/ACM conference paper title\n"
                "- Do NOT use quotes around it\n"
                "- Output ONLY the title, nothing else\n\n"
                f"Related papers for context:\n{all_paper_titles}"
            )
            title = self.generate_response(title_prompt, max_tokens=100, temperature=0.6).split('\n')[0].strip('"').strip("'")
            
            # ═══════════════════════════════════════════
            #              INTRODUCTION
            # ═══════════════════════════════════════════
            print("📄 Generating Introduction...")
            intro_prompt = (
                f"Write the INTRODUCTION section for a research synopsis on: \"{research_topic}\"\n\n"
                f"Context from related research papers:\n{paper_context}\n\n"
                "Requirements:\n"
                "- Write exactly ONE well-structured paragraph of 250-300 words\n"
                "- Start by establishing the broader domain and its significance\n"
                "- Narrow down to the specific problem area and why it matters\n"
                "- Highlight 2-3 key challenges or gaps in current approaches\n"
                "- End with a sentence that naturally leads into the need for this research\n"
                "- Use present tense for established facts, present perfect for recent developments\n"
                "- Do NOT use any markdown, bullet points, or headings\n"
                "- Do NOT start with 'The field of...' or 'In recent years...'\n"
                "- Write in formal academic prose with strong technical vocabulary"
            )
            introduction = self.generate_response(intro_prompt, max_tokens=600, temperature=0.45)
            
            # ═══════════════════════════════════════════
            #               RATIONALE
            # ═══════════════════════════════════════════
            print("📄 Generating Rationale...")
            rationale_prompt = (
                f"Write the RATIONALE/NEED FOR STUDY section for research on: \"{research_topic}\"\n\n"
                f"Context from related research papers:\n{paper_context}\n\n"
                "Requirements:\n"
                "- Write exactly ONE dense paragraph of 180-220 words\n"
                "- Explain WHY this research is necessary — what gap does it fill?\n"
                "- Reference the limitations of existing work (without naming specific papers)\n"
                "- Discuss the real-world consequences if this problem remains unsolved\n"
                "- Mention which stakeholders benefit (industry, academia, society)\n"
                "- End with the unique contribution this project aims to make\n"
                "- Do NOT use any markdown, bullet points, or headings\n"
                "- Write as a cohesive argument, not a list of reasons"
            )
            rationale = self.generate_response(rationale_prompt, max_tokens=500, temperature=0.4)
            
            # ═══════════════════════════════════════════
            #              OBJECTIVES
            # ═══════════════════════════════════════════
            print("📄 Generating Objectives...")
            objectives_prompt = (
                f"Write the OBJECTIVES section for a research project on: \"{research_topic}\"\n\n"
                "Requirements:\n"
                "- List exactly 4-5 specific, measurable research objectives\n"
                "- Format as a numbered list: 1. 2. 3. 4. 5.\n"
                "- Each objective MUST start with an action verb: 'To design...', 'To develop...', 'To evaluate...', 'To analyze...', 'To implement...'\n"
                "- Each objective should be ONE clear sentence (15-25 words)\n"
                "- Objectives should be logically ordered: study → design → implement → evaluate → optimize\n"
                "- Make them SPECIFIC to this topic, not generic research objectives\n"
                "- Do NOT add any introductory text before the list\n"
                "- Do NOT use sub-bullets, markdown, or any other formatting"
            )
            objectives = self.generate_response(objectives_prompt, max_tokens=400, temperature=0.4)
            
            # ═══════════════════════════════════════════
            #           LITERATURE REVIEW
            # ═══════════════════════════════════════════
            print("📄 Generating Literature Review...")
            lit_review_prompt = (
                f"Write the LITERATURE REVIEW section for research on: \"{research_topic}\"\n\n"
                f"The following research papers were surveyed:\n{paper_context}\n\n"
                "Requirements:\n"
                "- Write 450-550 words across 4-5 flowing paragraphs\n"
                "- Paragraph 1: Establish the evolution of research in this domain — early approaches and foundational work\n"
                "- Paragraph 2: Discuss recent methodological advances and the techniques that gained traction\n"
                "- Paragraph 3: Analyze the key findings from the surveyed papers above — what did they achieve, what methods did they use?\n"
                "- Paragraph 4: Identify common limitations, gaps, and unresolved challenges across existing literature\n"
                "- Paragraph 5 (optional): Synthesize how this project addresses the identified gaps\n"
                "- DO NOT use in-text citations like (Author, Year) or [1] — instead use phrases like 'prior studies suggest...', 'recent investigations have demonstrated...', 'existing frameworks have shown...'\n"
                "- Each paragraph should flow into the next with proper transitions\n"
                "- Do NOT use any markdown formatting, bullet points, headings, or bold text\n"
                "- Write in formal past tense for describing what researchers did, present tense for established facts"
            )
            literature_review = self.generate_response(lit_review_prompt, max_tokens=1200, temperature=0.45)
            
            # ═══════════════════════════════════════════
            #           FEASIBILITY STUDY
            # ═══════════════════════════════════════════
            print("📄 Generating Feasibility Study...")
            feasibility_prompt = (
                f"Write the FEASIBILITY STUDY section for: \"{research_topic}\"\n\n"
                "Structure the analysis under these four Roman numeral headings:\n\n"
                "I. Technical Feasibility\n"
                "Write 2-3 sentences about available technologies, frameworks, and tools. Name specific technologies relevant to this research domain.\n\n"
                "II. Economic Feasibility\n"
                "Write 2-3 sentences about cost-effectiveness. Mention open-source tools, cloud computing costs, and budget considerations.\n\n"
                "III. Operational Feasibility\n"
                "Write 2-3 sentences about practical implementation. Discuss timeline (typically 4-6 months for a project), team skills, and deployment feasibility.\n\n"
                "IV. Schedule Feasibility\n"
                "Write 2-3 sentences about timeline planning. Break the project into phases: literature survey, design, implementation, testing, documentation.\n\n"
                "Rules:\n"
                "- Use ONLY Roman numerals (I. II. III. IV.) for category headings\n"
                "- Under each heading, use numbered sub-points (1. 2.) if listing specific items\n"
                "- Do NOT use bullet points, asterisks, dashes, or markdown\n"
                "- Write in formal prose, not telegraphic notes\n"
                "- Be specific to this research topic, not generic"
            )
            feasibility = self.generate_response(feasibility_prompt, max_tokens=800, temperature=0.4)
            
            # ═══════════════════════════════════════════
            #             METHODOLOGY
            # ═══════════════════════════════════════════
            print("📄 Generating Methodology...")
            method_prompt = (
                f"Write the METHODOLOGY / PLANNING OF PROJECT section for: \"{research_topic}\"\n\n"
                f"Context from existing research approaches:\n{paper_context}\n\n"
                "Requirements:\n"
                "- Write 400-500 words across 4-5 flowing paragraphs\n"
                "- Paragraph 1: Research design overview — what type of study is this? (experimental, analytical, design-based, etc.)\n"
                "- Paragraph 2: Data collection strategy — what data is needed, from where, in what format, and how will it be gathered or generated?\n"
                "- Paragraph 3: Implementation approach — describe the system architecture, algorithms, or framework to be used. Name specific tools and technologies.\n"
                "- Paragraph 4: Evaluation strategy — what metrics will measure success? How will results be validated? (accuracy, precision, F1-score, user testing, etc.)\n"
                "- Paragraph 5 (optional): Timeline — briefly describe the phased approach\n"
                "- Make it SPECIFIC to this topic with actual technique names, not placeholder descriptions\n"
                "- Do NOT use any markdown formatting, bullet points, headings, or bold text\n"
                "- Write entirely in future tense ('The proposed system will...', 'Data will be collected...')"
            )
            methodology = self.generate_response(method_prompt, max_tokens=1000, temperature=0.45)
            
            # ═══════════════════════════════════════════
            #          FACILITIES REQUIRED
            # ═══════════════════════════════════════════
            print("📄 Generating Facilities Required...")
            facilities_prompt = (
                f"Write the FACILITIES REQUIRED section for: \"{research_topic}\"\n\n"
                "Structure as follows with Roman numerals and numbered sub-items:\n\n"
                "I. Hardware Requirements\n"
                "List 3-4 specific hardware items with exact specifications (e.g., 'Intel Core i5 10th Gen or higher processor', '16 GB DDR4 RAM', 'NVIDIA GTX 1650 or equivalent GPU with 4GB VRAM').\n\n"
                "II. Software Requirements\n"
                "List 4-5 specific software tools with versions (e.g., 'Python 3.10+', 'TensorFlow 2.x / PyTorch 1.12+', 'Visual Studio Code', 'Google Colab Pro').\n\n"
                "III. Development Tools\n"
                "List 3-4 tools (e.g., 'Git and GitHub for version control', 'Jupyter Notebook for prototyping', 'Docker for containerization').\n\n"
                "IV. Other Requirements\n"
                "List 2-3 items (e.g., 'High-speed internet connection (50 Mbps+)', 'Access to IEEE/ACM digital library', 'Cloud computing credits (AWS/GCP)').\n\n"
                "Rules:\n"
                "- Use Roman numerals (I. II. III. IV.) for main categories\n"
                "- Use numbers (1. 2. 3.) for items under each category\n"
                "- Do NOT use bullet points, asterisks, dashes, or markdown\n"
                "- Be SPECIFIC with names, versions, and specs relevant to this project\n"
                "- Do NOT add any summary or concluding paragraph"
            )
            facilities = self.generate_response(facilities_prompt, max_tokens=700, temperature=0.35)
            
            # ═══════════════════════════════════════════
            #          EXPECTED OUTCOMES
            # ═══════════════════════════════════════════
            print("📄 Generating Outcomes...")
            outcomes_prompt = (
                f"Write the EXPECTED OUTCOMES section for: \"{research_topic}\"\n\n"
                "Requirements:\n"
                "- Write 250-350 words across 2-3 paragraphs\n"
                "- Paragraph 1: Primary technical outcomes — what system, model, or solution will be delivered? What performance benchmarks are targeted?\n"
                "- Paragraph 2: Practical impact — how can industry, researchers, or end-users benefit from this work? What real-world problems does it solve?\n"
                "- Paragraph 3 (optional): Future scope — how can this work be extended or scaled in future research?\n"
                "- Include at least 2-3 quantifiable/measurable expected outcomes (e.g., 'achieve classification accuracy above 90%', 'reduce processing time by 40%')\n"
                "- Do NOT use any markdown formatting, bullet points, headings, or bold text\n"
                "- Write in future tense with confident but measured academic language\n"
                "- End on a strong note about the contribution to the field"
            )
            outcomes = self.generate_response(outcomes_prompt, max_tokens=700, temperature=0.45)
            
            # Return the synopsis as a structured object
            return {
                "title": title,
                "introduction": introduction,
                "rationale": rationale,
                "objectives": objectives,
                "literature_review": literature_review,
                "feasibility": feasibility,
                "methodology": methodology,
                "facilities": facilities,
                "outcomes": outcomes
            }
            
        except Exception as e:
            print(f"❌ Error creating synopsis: {str(e)}")
            return {
                "title": "Error Generating Synopsis",
                "introduction": "An error occurred while generating the synopsis.",
                "rationale": "",
                "objectives": "",
                "literature_review": "",
                "feasibility": "",
                "methodology": "",
                "facilities": "",
                "outcomes": ""
            }

    def save_synopsis(self, synopsis: Dict[str, str], filename: str = "data/research_synopsis.md"):
        """Save the synopsis to a markdown file"""
        print("💾 Saving Research Synopsis...")
        
        try:
            with open(filename, 'w', encoding='utf-8') as f:
                # Title only, no explanation
                f.write("# " + synopsis.get('title', '').strip() + "\n\n")
                f.write("---\n\n")
                
                # Introduction section with subsections
                f.write("# Introduction\n\n")
                f.write(synopsis.get('introduction', '') + "\n\n")
                
                # Rationale as a subsection
                f.write("### Rationale\n\n")
                f.write(synopsis.get('rationale', '') + "\n\n")
                
                # Objectives as a subsection
                f.write("### Objectives\n\n")
                f.write(synopsis.get('objectives', '') + "\n\n")
                
                # Main Sections
                main_sections = {
                    'Literature Review': synopsis.get('literature_review', ''),
                    'Feasibility Study': synopsis.get('feasibility', ''),
                    'Methodology/Planning of Project': synopsis.get('methodology', ''),
                    'Facilities Required for Proposed Work': synopsis.get('facilities', ''),
                    'Expected Outcomes': synopsis.get('outcomes', '')
                }
                
                for title, content in main_sections.items():
                    f.write(f"# {title}\n\n")
                    f.write(content + "\n\n")
                
                # References at the end
                f.write("# References\n\n")
                for paper in self.paper_analyses:
                    title = paper['Title']
                    authors = paper.get('Authors', '')
                    year = paper.get('Year', '')
                    url = paper.get('URL', '')
                    
                    ref = f"{authors} ({year}). {title}."
                    if url and url != 'N/A':
                        ref += f" Retrieved from {url}"
                    
                    f.write(f"{ref}\n\n")
            
            print(f"✅ Synopsis saved to {filename}")
            
        except Exception as e:
            print(f"❌ Error saving synopsis: {str(e)}")
            raise

    def save_synopsis_as_docx(self, synopsis: dict, filename: str = "data/research_synopsis.docx") -> str:
        """Save synopsis as a premium-formatted Word document"""
        doc = Document()

        # ── Page margins ──
        for section in doc.sections:
            section.top_margin = Cm(2.5)
            section.bottom_margin = Cm(2.5)
            section.left_margin = Cm(2.8)
            section.right_margin = Cm(2.8)

        # ── Color constants ──
        DARK_NAVY = RGBColor(0x0B, 0x1D, 0x35)       # #0B1D35
        ACCENT_TEAL = RGBColor(0x00, 0x96, 0x88)      # #009688
        DARK_TEAL = RGBColor(0x00, 0x6D, 0x6F)        # #006D6F
        LIGHT_GREY = RGBColor(0x66, 0x66, 0x66)       # #666666
        BODY_COLOR = RGBColor(0x2C, 0x2C, 0x2C)       # #2C2C2C
        WHITE = RGBColor(0xFF, 0xFF, 0xFF)

        # ── Helper: set font on a run ──
        def style_run(run, font_name='Calibri Light', size=11, color=BODY_COLOR, bold=False, italic=False):
            run.font.name = font_name
            run.font.size = Pt(size)
            run.font.color.rgb = color
            run.bold = bold
            run.italic = italic
            # Set East Asian font
            rPr = run._element.get_or_add_rPr()
            rFonts = rPr.find(qn('w:rFonts'))
            if rFonts is None:
                rFonts = parse_xml(f'<w:rFonts {nsdecls("w")} w:ascii="{font_name}" w:hAnsi="{font_name}" w:eastAsia="{font_name}"/>')
                rPr.insert(0, rFonts)

        # ── Helper: add shading to a paragraph ──
        def add_shading(paragraph, color_hex):
            shading_elm = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}" w:val="clear"/>')
            paragraph._element.get_or_add_pPr().append(shading_elm)

        # ── Helper: add left border accent to a paragraph ──
        def add_left_border(paragraph, color_hex="009688", width="18"):
            pPr = paragraph._element.get_or_add_pPr()
            borders = parse_xml(
                f'<w:pBorders {nsdecls("w")}>'
                f'  <w:left w:val="single" w:sz="{width}" w:space="8" w:color="{color_hex}"/>'
                f'</w:pBorders>'
            )
            pPr.append(borders)

        # ── Helper: add bottom border ──
        def add_bottom_border(paragraph, color_hex="CCCCCC", width="4"):
            pPr = paragraph._element.get_or_add_pPr()
            borders = parse_xml(
                f'<w:pBorders {nsdecls("w")}>'
                f'  <w:bottom w:val="single" w:sz="{width}" w:space="4" w:color="{color_hex}"/>'
                f'</w:pBorders>'
            )
            pPr.append(borders)

        # ── Helper: styled body paragraph ──
        def add_body_paragraph(text, spacing_after=8):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.space_after = Pt(spacing_after)
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.line_spacing = 1.3
            run = p.add_run(text)
            style_run(run, font_name='Calibri Light', size=11, color=BODY_COLOR)
            return p

        # ── Helper: section heading (H1) with accent bar ──
        def add_section_heading(text):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(24)
            p.paragraph_format.space_after = Pt(12)
            p.paragraph_format.line_spacing = 1.0
            run = p.add_run(text.upper())
            style_run(run, font_name='Calibri', size=14, color=DARK_NAVY, bold=True)
            run.font.letter_spacing = Pt(1.2)
            add_left_border(p, color_hex="009688", width="24")
            return p

        # ── Helper: sub-heading (H2) ──
        def add_sub_heading(text):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(16)
            p.paragraph_format.space_after = Pt(8)
            run = p.add_run(text)
            style_run(run, font_name='Calibri', size=12, color=DARK_TEAL, bold=True)
            add_bottom_border(p, color_hex="E0E0E0", width="4")
            return p

        # ═══════════════════════════════════════════
        #                TITLE PAGE
        # ═══════════════════════════════════════════

        # Add some top spacing
        for _ in range(4):
            spacer = doc.add_paragraph()
            spacer.paragraph_format.space_after = Pt(0)
            spacer.paragraph_format.space_before = Pt(0)

        # Title box with dark navy background
        title_p = doc.add_paragraph()
        title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        title_p.paragraph_format.space_after = Pt(0)
        title_p.paragraph_format.space_before = Pt(20)
        # Add padding via line spacing
        title_p.paragraph_format.line_spacing = 1.8
        add_shading(title_p, "0B1D35")
        title_run = title_p.add_run(synopsis['title'].upper())
        style_run(title_run, font_name='Calibri', size=22, color=WHITE, bold=True)
        title_run.font.letter_spacing = Pt(2)

        # Accent line under title
        accent_p = doc.add_paragraph()
        accent_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        accent_p.paragraph_format.space_after = Pt(4)
        accent_p.paragraph_format.space_before = Pt(0)
        add_shading(accent_p, "009688")
        accent_run = accent_p.add_run("  ")
        accent_run.font.size = Pt(4)

        # "Research Synopsis" subtitle
        subtitle_p = doc.add_paragraph()
        subtitle_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        subtitle_p.paragraph_format.space_before = Pt(20)
        subtitle_p.paragraph_format.space_after = Pt(6)
        sub_run = subtitle_p.add_run("RESEARCH SYNOPSIS")
        style_run(sub_run, font_name='Calibri', size=13, color=ACCENT_TEAL, bold=False)
        sub_run.font.letter_spacing = Pt(4)

        # Generated by tag
        gen_p = doc.add_paragraph()
        gen_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        gen_p.paragraph_format.space_before = Pt(40)
        gen_p.paragraph_format.space_after = Pt(4)
        gen_run = gen_p.add_run("Generated by")
        style_run(gen_run, font_name='Calibri Light', size=10, color=LIGHT_GREY, italic=True)

        brand_p = doc.add_paragraph()
        brand_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        brand_p.paragraph_format.space_before = Pt(2)
        brand_run = brand_p.add_run("ResearchX")
        style_run(brand_run, font_name='Calibri', size=16, color=DARK_NAVY, bold=True)
        brand_run.font.letter_spacing = Pt(1)

        tagline_p = doc.add_paragraph()
        tagline_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        tagline_p.paragraph_format.space_before = Pt(2)
        tag_run = tagline_p.add_run("AI-Powered Research Engine")
        style_run(tag_run, font_name='Calibri Light', size=9, color=LIGHT_GREY)
        tag_run.font.letter_spacing = Pt(2)

        # Page break after title page
        doc.add_page_break()

        # ═══════════════════════════════════════════
        #               CONTENT PAGES
        # ═══════════════════════════════════════════

        # ── Introduction ──
        add_section_heading("Introduction")
        add_body_paragraph(synopsis['introduction'])

        # ── Rationale ──
        add_sub_heading("Rationale")
        add_body_paragraph(synopsis['rationale'])

        # ── Objectives ──
        add_sub_heading("Objectives")
        # Parse objectives - each line gets its own paragraph
        obj_lines = [l.strip() for l in synopsis['objectives'].split('\n') if l.strip()]
        for line in obj_lines:
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.left_indent = Cm(0.8)
            p.paragraph_format.line_spacing = 1.3
            run = p.add_run(line)
            style_run(run, font_name='Calibri Light', size=11, color=BODY_COLOR)

        # ── Literature Review ──
        add_section_heading("Literature Review")
        # Split into paragraphs if there are double newlines
        lit_paras = [p.strip() for p in synopsis['literature_review'].split('\n\n') if p.strip()]
        if len(lit_paras) <= 1:
            lit_paras = [p.strip() for p in synopsis['literature_review'].split('\n') if p.strip()]
        for para in lit_paras:
            add_body_paragraph(para)

        # ── Feasibility Study ──
        add_section_heading("Feasibility Study")
        feas_paras = [p.strip() for p in synopsis['feasibility'].split('\n') if p.strip()]
        for para in feas_paras:
            # Check if it's a Roman numeral heading
            if para.startswith(('I.', 'II.', 'III.', 'IV.')):
                sub_p = doc.add_paragraph()
                sub_p.paragraph_format.space_before = Pt(10)
                sub_p.paragraph_format.space_after = Pt(4)
                sub_p.paragraph_format.line_spacing = 1.3
                run = sub_p.add_run(para)
                style_run(run, font_name='Calibri', size=11, color=DARK_TEAL, bold=True)
            elif para.strip().startswith(('1.', '2.', '3.', '4.', '5.')):
                p = doc.add_paragraph()
                p.paragraph_format.space_after = Pt(3)
                p.paragraph_format.left_indent = Cm(1.0)
                p.paragraph_format.line_spacing = 1.3
                run = p.add_run(para)
                style_run(run, font_name='Calibri Light', size=10.5, color=BODY_COLOR)
            else:
                add_body_paragraph(para)

        # ── Methodology ──
        add_section_heading("Methodology / Planning of Project")
        meth_paras = [p.strip() for p in synopsis['methodology'].split('\n\n') if p.strip()]
        if len(meth_paras) <= 1:
            meth_paras = [p.strip() for p in synopsis['methodology'].split('\n') if p.strip()]
        for para in meth_paras:
            add_body_paragraph(para)

        # ── Facilities Required ──
        add_section_heading("Facilities Required")
        fac_lines = [l.strip() for l in synopsis['facilities'].split('\n') if l.strip()]
        for line in fac_lines:
            if line.startswith(('I.', 'II.', 'III.', 'IV.')):
                sub_p = doc.add_paragraph()
                sub_p.paragraph_format.space_before = Pt(10)
                sub_p.paragraph_format.space_after = Pt(4)
                sub_p.paragraph_format.line_spacing = 1.3
                run = sub_p.add_run(line)
                style_run(run, font_name='Calibri', size=11, color=DARK_TEAL, bold=True)
            elif line.strip().startswith(('1.', '2.', '3.', '4.', '5.')):
                p = doc.add_paragraph()
                p.paragraph_format.space_after = Pt(3)
                p.paragraph_format.left_indent = Cm(1.0)
                p.paragraph_format.line_spacing = 1.3
                run = p.add_run(line)
                style_run(run, font_name='Calibri Light', size=10.5, color=BODY_COLOR)
            else:
                add_body_paragraph(line)

        # ── Expected Outcomes ──
        add_section_heading("Expected Outcomes")
        out_paras = [p.strip() for p in synopsis['outcomes'].split('\n\n') if p.strip()]
        if len(out_paras) <= 1:
            out_paras = [p.strip() for p in synopsis['outcomes'].split('\n') if p.strip()]
        for para in out_paras:
            add_body_paragraph(para)

        # ── References ──
        add_section_heading("References")
        if hasattr(self, 'paper_analyses') and self.paper_analyses:
            for i, paper in enumerate(self.paper_analyses, 1):
                p = doc.add_paragraph()
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                p.paragraph_format.space_after = Pt(6)
                p.paragraph_format.left_indent = Cm(1.2)
                p.paragraph_format.first_line_indent = Cm(-1.2)
                p.paragraph_format.line_spacing = 1.2

                # Number
                num_run = p.add_run(f"[{i}]  ")
                style_run(num_run, font_name='Calibri', size=10, color=ACCENT_TEAL, bold=True)

                # Author + Year
                authors = paper.get('Authors', 'Unknown')
                year = paper.get('Year', 'n.d.')
                auth_run = p.add_run(f"{authors} ({year}). ")
                style_run(auth_run, font_name='Calibri Light', size=10, color=BODY_COLOR)

                # Title in italic
                title_run = p.add_run(f"{paper['Title']}. ")
                style_run(title_run, font_name='Calibri Light', size=10, color=BODY_COLOR, italic=True)

                # URL
                url = paper.get('URL', '')
                if url and url != 'N/A':
                    url_run = p.add_run(url)
                    style_run(url_run, font_name='Calibri Light', size=9, color=ACCENT_TEAL)

        # ═══════════════════════════════════════════
        #             FOOTER ON ALL PAGES
        # ═══════════════════════════════════════════
        for section in doc.sections:
            footer = section.footer
            footer.is_linked_to_previous = False
            fp = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
            fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
            fp.paragraph_format.space_before = Pt(8)
            fr = fp.add_run("ResearchX  •  AI-Powered Research Engine")
            style_run(fr, font_name='Calibri Light', size=8, color=LIGHT_GREY, italic=True)

        # Ensure directory exists
        os.makedirs(os.path.dirname(filename), exist_ok=True)

        # Save the document
        doc.save(filename)
        return filename
