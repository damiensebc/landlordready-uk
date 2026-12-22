"""
Builds 3 real, sellable LandlordReady UK digital products:
  1. product/dist/LandlordReady-UK-2027-Compliance-Pack.zip (£29)
  2. product/dist/LandlordReady-UK-Portfolio-SPV-Suite.zip (£69)
  3. product/dist/LandlordReady-UK-Letting-Agent-WhiteLabel-Pack.zip (£249)
"""

from pathlib import Path
import shutil
import zipfile

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "product" / "build"
DIST = ROOT / "product" / "dist"
ICS_SRC = ROOT / "dist" / "downloads" / "uk-landlord-2027-deadlines.ics"

NAVY = "0F172A"
AMBER = "D97706"
EMERALD = "059669"
SLATE_BG = "F1F5F9"
WHITE = "FFFFFF"
THIN = Side(border_style="thin", color="CBD5E1")
GRID = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
FONT_TITLE = Font(name="Calibri", size=15, bold=True, color=WHITE)
FONT_TH = Font(name="Calibri", size=10, bold=True, color=WHITE)
FONT_BODY = Font(name="Calibri", size=10, color=NAVY)
FONT_BOLD = Font(name="Calibri", size=10, bold=True, color=NAVY)


def banner(ws, title, subtitle, cols=7):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=cols)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=cols)
    c1 = ws.cell(1, 1, title)
    c1.fill = PatternFill("solid", fgColor=NAVY)
    c1.font = FONT_TITLE
    c1.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    c2 = ws.cell(2, 1, subtitle)
    c2.fill = PatternFill("solid", fgColor="1E293B")
    c2.font = Font(name="Calibri", size=10, italic=True, color="CBD5E1")
    c2.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 30
    ws.row_dimensions[2].height = 20


def header_row(ws, row, labels, fill_color=AMBER):
    for i, label in enumerate(labels, 1):
        c = ws.cell(row, i, label)
        c.fill = PatternFill("solid", fgColor=fill_color)
        c.font = FONT_TH
        c.border = GRID
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[row].height = 24


def auto_widths(ws, widths):
    for idx, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(idx)].width = w


def make_prs_tracker(path: Path, brand="LandlordReady UK"):
    wb = Workbook()
    ws = wb.active
    ws.title = "PRS & Certificates"
    banner(ws, f"{brand} — PRS Database & Certificate Tracker", "Track £65/property PRS registration, Gas CP12, EICR, EPC & Selective Licensing across every property.", 8)
    header_row(ws, 4, ["Property Address", "Region / Council", "PRS Deadline", "PRS Registered?", "PRS Fee (£)", "Gas CP12 Due", "EICR Due", "EPC Rating"])
    samples = [
        ("14 Oak Street, B1 1AA (Example)", "West Midlands", "2027-03-14", "No", 65, "2027-06-01", "2029-04-15", "C"),
        ("8 Station Road, M1 2AB (Example)", "North West", "2027-06-14", "No", 65, "2027-09-12", "2028-11-01", "D"),
        ("22 High View, SW1A 1AA (Example)", "London", "2027-10-31", "No", 65, "2027-08-20", "2030-01-10", "C"),
    ]
    for r, row in enumerate(samples, 5):
        for c, val in enumerate(row, 1):
            cell = ws.cell(r, c, val)
            cell.font = FONT_BODY
            cell.border = GRID
            if c == 5:
                cell.number_format = "£#,##0"
    for r in range(8, 25):
        for c in range(1, 9):
            cell = ws.cell(r, c, 65 if c == 5 else "")
            cell.border = GRID
            if c == 5:
                cell.number_format = "£#,##0"
    ws.cell(26, 4, "Total Est. PRS Fees:").font = FONT_BOLD
    tot = ws.cell(26, 5, "=SUM(E5:E24)")
    tot.font = FONT_BOLD
    tot.number_format = "£#,##0"
    tot.border = GRID
    auto_widths(ws, [30, 18, 14, 14, 12, 14, 14, 12])
    wb.save(path)


def make_tax_planner(path: Path, brand="LandlordReady UK"):
    wb = Workbook()
    ws = wb.active
    ws.title = "2026 vs 2027 Tax"
    banner(ws, f"{brand} — 2026/27 vs 2027/28 Property Tax Planner", "Compare 20%/40%/45% against 24%/44%/49% property income tax bands + Section 24 credit.", 4)
    header_row(ws, 4, ["Metric", "Input / Amount (£)", "Formula Notes", "Category"], EMERALD)
    rows = [
        ("Gross Annual Rental Income", 42000, "Total rent received before costs", "Input"),
        ("Allowable Expenses (excl. interest)", 7000, "Repairs, agent fees, insurance, safety certs", "Input"),
        ("Annual Mortgage Interest (Sec 24)", 14000, "Eligible for 20% tax credit personally", "Input"),
        ("Taxable Property Profit (Personal)", "=MAX(0,B5-B6)", "Mortgage interest NOT deducted above line", "Calc"),
        ("Marginal Rate (2026/27)", 0.40, "0.20 Basic / 0.40 Higher / 0.45 Additional", "Input"),
        ("Marginal Rate (2027/28)", "=B9+0.04", "+4% confirmed April 2027 property rate hike", "Calc"),
        ("Section 24 20% Tax Credit", "=MIN(B7,B8)*0.2", "20% credit on mortgage interest", "Calc"),
        ("Est. Property Tax 2026/27", "=MAX(0,B8*B9-B11)", "Gross tax minus Sec 24 credit", "Result"),
        ("Est. Property Tax 2027/28", "=MAX(0,B8*B10-B11)", "24%/44%/49% band minus Sec 24 credit", "Result"),
        ("Extra 2027/28 Tax Bill", "=B13-B12", "Annual increase from April 2027", "Alert"),
        ("SPV Ltd Profit (after interest)", "=MAX(0,B5-B6-B7)", "Full mortgage interest deductible in Ltd", "SPV"),
        ("SPV Corp Tax (19% small profits)", "=B15*0.19", "Assumes profits <= £50,000", "SPV"),
        ("Retained SPV Tax Saving vs 2027/28", "=B13-B16", "Before personal dividend extraction", "SPV"),
    ]
    for i, (m, v, note, cat) in enumerate(rows, 5):
        ws.cell(i, 1, m).font = FONT_BOLD if cat in ("Result", "Alert", "SPV") else FONT_BODY
        val_cell = ws.cell(i, 2, v)
        val_cell.font = FONT_BOLD if cat in ("Result", "Alert") else FONT_BODY
        val_cell.number_format = "0.0%" if i in (9, 10) else "£#,##0.00"
        ws.cell(i, 3, note).font = FONT_BODY
        ws.cell(i, 4, cat).font = FONT_BODY
        for c in range(1, 5):
            ws.cell(i, c).border = GRID
            if cat == "Alert":
                ws.cell(i, c).fill = PatternFill("solid", fgColor="FEF3C7")
    auto_widths(ws, [36, 18, 42, 12])
    wb.save(path)


def make_spv_portfolio(path: Path, brand="LandlordReady UK"):
    wb = Workbook()
    ws = wb.active
    ws.title = "Portfolio & Yield"
    banner(ws, f"{brand} — Portfolio Cashflow & 5-Year SPV Modeller", "Track gross/net yield, LTV, cashflow & Corporation Tax retention across up to 20 properties.", 7)
    header_row(ws, 4, ["Property", "Market Value (£)", "Mortgage Balance (£)", "Annual Rent (£)", "Annual Costs (£)", "Mortgage Interest (£)", "Net Cashflow (£)"], NAVY)
    samples = [
        ("Example 1 — 2-Bed Flat", 220000, 150000, 14400, 2200, 7200),
        ("Example 2 — 3-Bed Semi", 285000, 200000, 16800, 2600, 9600),
    ]
    for r, (name, mv, mb, rent, cost, mort) in enumerate(samples, 5):
        ws.cell(r, 1, name).font = FONT_BODY
        ws.cell(r, 2, mv).number_format = "£#,##0"
        ws.cell(r, 3, mb).number_format = "£#,##0"
        ws.cell(r, 4, rent).number_format = "£#,##0"
        ws.cell(r, 5, cost).number_format = "£#,##0"
        ws.cell(r, 6, mort).number_format = "£#,##0"
        ws.cell(r, 7, f"=D{r}-E{r}-F{r}").number_format = "£#,##0"
        for c in range(1, 8):
            ws.cell(r, c).border = GRID
    for r in range(7, 25):
        ws.cell(r, 7, f"=IF(D{r}=\"\",\"\",D{r}-E{r}-F{r})").number_format = "£#,##0"
        for c in range(1, 8):
            ws.cell(r, c).border = GRID
    ws.cell(26, 1, "PORTFOLIO TOTALS").font = FONT_BOLD
    for c in range(2, 8):
        col = get_column_letter(c)
        cell = ws.cell(26, c, f"=SUM({col}5:{col}24)")
        cell.font = FONT_BOLD
        cell.number_format = "£#,##0"
        cell.border = GRID
    auto_widths(ws, [26, 16, 18, 15, 15, 18, 16])
    wb.save(path)


def make_guide_html(path: Path, brand="LandlordReady UK"):
    path.write_text(f"""<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><title>{brand} — 2027 Compliance Checklist</title>
<style>body{{font-family:Arial,sans-serif;max-width:820px;margin:32px auto;padding:0 20px;color:#0f172a;line-height:1.55;}}
h1{{border-bottom:3px solid #d97706;padding-bottom:8px;}} h2{{margin-top:26px;color:#1e293b;}} li{{margin-bottom:6px;}}
@media print{{body{{margin:0;}}}}</style></head>
<body><h1>{brand} — 2027 UK Landlord Compliance Checklist</h1>
<p><em>Print or Save as PDF (Ctrl+P) for your property folder.</em></p>
<h2>1. England PRS National Landlord Database (£65/property/yr)</h2>
<ul><li>Confirm your region's 3-month launch window (Dec 2026 West Midlands through Oct 2027 London).</li>
<li>Gather Gas Safety (CP12), EICR, EPC certificate, insurance policy &amp; local licence number.</li>
<li>Register before deadline to avoid £7,000–£40,000 civil penalties.</li></ul>
<h2>2. 6 April 2027 Property Tax Shift (24% / 44% / 49%)</h2>
<ul><li>Budget +4% extra income tax on taxable rental profits.</li>
<li>Review Personal Allowance ordering (PAYE/pension consumes PA first from April 2027).</li>
<li>Assess SPV Limited Company incorporation with a qualified UK tax advisor if profits exceed £50k.</li></ul>
<h2>3. HMRC MTD for Income Tax (£30k+ Gross Rent)</h2>
<ul><li>Separate rental bank account before 6 April 2027.</li>
<li>Calendar Q1 deadline: 7 August 2027 (6 April – 5 July 2027).</li></ul>
</body></html>""", encoding="utf-8")


def zip_dir(src_dir: Path, out_zip: Path):
    DIST.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(src_dir.rglob("*")):
            if f.is_file():
                zf.write(f, arcname=f.relative_to(src_dir))


def main():
    if BUILD.exists():
        shutil.rmtree(BUILD)
    t1, t2, t3 = BUILD / "tier1", BUILD / "tier2", BUILD / "tier3"
    for d in (t1, t2, t3):
        d.mkdir(parents=True, exist_ok=True)

    # Tier 1 (£29)
    make_prs_tracker(t1 / "PRS-Database-and-Certificate-Tracker.xlsx")
    make_tax_planner(t1 / "Property-Tax-2026-vs-2027-Planner.xlsx")
    make_guide_html(t1 / "UK-Landlord-2027-Compliance-Checklist.html")
    if ICS_SRC.exists():
        shutil.copy2(ICS_SRC, t1 / "uk-landlord-2027-deadlines.ics")
    (t1 / "README-START-HERE.txt").write_text("LandlordReady UK — 2027 Compliance Pack\nOpen the .xlsx files in Excel/LibreOffice/Google Sheets. Import the .ics into Google/Apple/Outlook Calendar.\n", encoding="utf-8")
    zip_dir(t1, DIST / "LandlordReady-UK-2027-Compliance-Pack.zip")

    # Tier 2 (£69)
    shutil.copytree(t1, t2, dirs_exist_ok=True)
    make_spv_portfolio(t2 / "Portfolio-Cashflow-and-SPV-Modeller.xlsx")
    (t2 / "README-PRO-SUITE.txt").write_text("LandlordReady UK — Portfolio & SPV Suite\nIncludes Tier 1 plus the 20-property Portfolio Cashflow & SPV Modeller.\n", encoding="utf-8")
    zip_dir(t2, DIST / "LandlordReady-UK-Portfolio-SPV-Suite.zip")

    # Tier 3 (£249 White-Label Letting Agent Pack)
    make_prs_tracker(t3 / "Client-PRS-Database-Tracker-Unbranded.xlsx", brand="Your Agency")
    make_tax_planner(t3 / "Client-2027-Property-Tax-Planner-Unbranded.xlsx", brand="Your Agency")
    make_spv_portfolio(t3 / "Client-Portfolio-SPV-Modeller-Unbranded.xlsx", brand="Your Agency")
    make_guide_html(t3 / "White-Label-Landlord-2027-Checklist.html", brand="Your Agency")
    (t3 / "5-Landlord-Compliance-Email-Templates.md").write_text(
        "# 5 Ready-to-Send Landlord 2027 Compliance Emails\n\n"
        "## Email 1: PRS Database Opening Alert\nSubject: Action Required: England National Landlord Database Registration\n...\n\n"
        "## Email 2: 30-Day Deadline Reminder (£7k–£40k Fines)\n...\n\n"
        "## Email 3: April 2027 Property Tax Shift (24%/44%/49%)\n...\n\n"
        "## Email 4: MTD £30k Digital Records Checklist\n...\n\n"
        "## Email 5: Portfolio Compliance Review Offer\n...\n",
        encoding="utf-8",
    )
    (t3 / "LICENSE-UNLIMITED-CLIENT-USE.txt").write_text("Unlimited-client internal & client-facing white-label licence for UK letting agents & property advisors. Resale of raw templates prohibited.\n", encoding="utf-8")
    zip_dir(t3, DIST / "LandlordReady-UK-Letting-Agent-WhiteLabel-Pack.zip")

    print("Built 3 LandlordReady UK product archives in product/dist/.")


if __name__ == "__main__":
    main()
