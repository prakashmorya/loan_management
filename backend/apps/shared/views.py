from datetime import datetime
from io import BytesIO
from xml.sax.saxutils import escape

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Sum
from django.http import HttpResponse
from django.utils.dateparse import parse_date
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.properties import PageSetupProperties
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from rest_framework import generics, status, views
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import ActivityLog
from .serializers import ActivityLogSerializer
from apps.accounts.permissions import IsAdmin
from apps.institutions.models import Institution
from apps.leads.models import Lead
from apps.loans.models import LoanApplication

CustomUser = get_user_model()

COMPANY_NAME = getattr(settings, 'COMPANY_NAME', 'LoanManage')
COMPANY_TAGLINE = getattr(settings, 'COMPANY_TAGLINE', 'Loan Management System')

ADMIN_ROLES = ('admin', 'super_admin')


def _allowed_report_types(user):
    """Report types each role may export (also enforced by the export views)."""
    if user.role in ADMIN_ROLES:
        return {'loans', 'leads', 'users', 'institutions'}
    if user.role == 'telecaller':
        return {'leads'}
    return {'loans', 'leads'}

BRAND_NAVY = colors.HexColor('#0F172A')
BRAND_INDIGO = colors.HexColor('#4F46E5')
BRAND_LIGHT = colors.HexColor('#EEF2FF')
BRAND_BORDER = colors.HexColor('#E2E8F0')
BRAND_MUTED = colors.HexColor('#64748B')


# ---------------------------------------------------------------------------
# Shared report helpers
# ---------------------------------------------------------------------------

def _money(value):
    if value in (None, ''):
        return '-'
    try:
        number = float(value)
    except (TypeError, ValueError):
        return str(value)
    return f"Rs. {_indian_number(number)}"


def _indian_number(number):
    negative = number < 0
    value = abs(number)
    whole = f"{value:.0f}"
    if len(whole) > 3:
        last_three = whole[-3:]
        rest = whole[:-3]
        groups = []
        while len(rest) > 2:
            groups.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.insert(0, rest)
        whole = ','.join(groups + [last_three])
    return f"-{whole}" if negative else whole


def _fmt_date(value):
    if not value:
        return '-'
    return value.strftime('%d %b %Y')


def _fmt_datetime(value):
    if not value:
        return '-'
    return value.strftime('%d %b %Y, %I:%M %p')


def _choice_label(choices, value):
    return dict(choices).get(value, value)


def _apply_dates(queryset, date_from, date_to, field='created_at'):
    if date_from:
        queryset = queryset.filter(**{f'{field}__date__gte': date_from})
    if date_to:
        queryset = queryset.filter(**{f'{field}__date__lte': date_to})
    return queryset


def _truthy_param(value):
    if value in ('true', 'True', '1'):
        return True
    if value in ('false', 'False', '0'):
        return False
    return None


def _parse_date_param(request, name):
    return parse_date((request.query_params.get(name) or '').strip())


def _meta_filters(request, date_from, date_to):
    filters = []
    if date_from:
        filters.append(('From', _fmt_date(date_from)))
    if date_to:
        filters.append(('To', _fmt_date(date_to)))
    search = (request.query_params.get('q') or '').strip()
    if search:
        filters.append(('Search', search))
    return filters


def _report_spec(export_type, request):
    user = request.user
    date_from = _parse_date_param(request, 'date_from')
    date_to = _parse_date_param(request, 'date_to')
    search = (request.query_params.get('q') or '').strip()
    filters = _meta_filters(request, date_from, date_to)

    if export_type == 'loans':
        status_filter = request.query_params.get('status') or ''
        product_filter = request.query_params.get('product') or ''
        sourcing_filter = request.query_params.get('sourcing') or ''

        queryset = LoanApplication.objects.select_related('customer', 'bank_nbfc', 'created_by')
        is_admin = user.role in ADMIN_ROLES
        if not is_admin:
            queryset = queryset.filter(created_by=user)
            filters.append(('Scope', 'My loans'))
        if status_filter:
            queryset = queryset.filter(status=status_filter)
            filters.append(('Status', _choice_label(LoanApplication.STATUS_CHOICES, status_filter)))
        if product_filter:
            queryset = queryset.filter(product=product_filter)
            filters.append(('Product', _choice_label(LoanApplication.PRODUCT_CHOICES, product_filter)))
        if sourcing_filter:
            queryset = queryset.filter(sourcing=sourcing_filter)
            filters.append(('Sourcing', _choice_label(LoanApplication.SOURCING_CHOICES, sourcing_filter)))
        if search:
            queryset = queryset.filter(
                Q(customer__customer_name__icontains=search)
                | Q(customer__mobile__icontains=search)
                | Q(contact_no__icontains=search)
                | Q(los_app_id__icontains=search)
                | Q(location__icontains=search)
            )
        queryset = _apply_dates(queryset, date_from, date_to)

        summary = [
            ('Total Loans', queryset.count()),
            ('Total Amount', _money(queryset.aggregate(total=Sum('loan_amount'))['total'])),
            ('Approved', queryset.filter(status='approved').count()),
            ('Disbursed', queryset.filter(status='disbursed').count()),
        ]

        headers = [
            'S.No', 'Login Date', 'Customer', 'Mobile', 'Bank / NBFC', 'Product',
            'Amount', 'Tenure', 'Rate', 'CIBIL', 'Status', 'Sourcing', 'Created By',
        ]
        widths = [26, 50, 95, 55, 78, 62, 66, 38, 34, 32, 52, 55, 70]
        rows = []
        for loan in queryset:
            customer = loan.customer
            rows.append([
                str(loan.s_no),
                _fmt_date(loan.login_date),
                customer.customer_name if customer else '-',
                (customer.mobile if customer and customer.mobile else loan.contact_no) or '-',
                loan.bank_nbfc.institution_name if loan.bank_nbfc else '-',
                loan.get_product_display() if loan.product else (loan.loan_type or '-'),
                _money(loan.loan_amount),
                f'{loan.tenure} mo' if loan.tenure else '-',
                f'{loan.interest_rate}%' if loan.interest_rate is not None else '-',
                str(loan.cibil) if loan.cibil is not None else '-',
                loan.get_status_display(),
                loan.get_sourcing_display() if loan.sourcing else '-',
                loan.created_by.name if loan.created_by else '-',
            ])

        return {
            'title': 'My Loans Report' if not is_admin else 'Loans Report',
            'description': (
                'Loan applications you created, with customer, product and status details.'
                if not is_admin else
                'Complete loan application pipeline with customer, product and status details.'
            ),
            'headers': headers,
            'widths': widths,
            'rows': rows,
            'summary': summary,
            'filters': filters,
            'right_align': {6, 8},
            'center_align': {0, 1, 7, 9, 10},
        }

    if export_type == 'users':
        role_filter = request.query_params.get('role') or ''
        active_filter = _truthy_param(request.query_params.get('is_active'))

        queryset = CustomUser.objects.annotate(
            leads_created_count=Count('created_leads', distinct=True),
            leads_assigned_count=Count('assigned_leads', distinct=True),
        )
        if role_filter:
            queryset = queryset.filter(role=role_filter)
            filters.append(('Role', _choice_label(CustomUser.ROLE_CHOICES, role_filter)))
        if active_filter is not None:
            queryset = queryset.filter(is_active=active_filter)
            filters.append(('Account Status', 'Active' if active_filter else 'Inactive'))
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(email__icontains=search) | Q(phone__icontains=search)
            )
        queryset = _apply_dates(queryset, date_from, date_to).order_by('name')

        summary = [
            ('Total Users', queryset.count()),
            ('Active', queryset.filter(is_active=True).count()),
            ('Employees', queryset.filter(role='employee').count()),
            ('Telecallers', queryset.filter(role='telecaller').count()),
        ]

        headers = ['Name', 'Email', 'Phone', 'Role', 'Status', 'Leads Created', 'Assigned Leads', 'Created At']
        widths = [100, 150, 72, 72, 52, 62, 62, 82]
        rows = []
        for user in queryset:
            rows.append([
                user.name,
                user.email,
                user.phone or '-',
                _choice_label(CustomUser.ROLE_CHOICES, user.role),
                'Active' if user.is_active else 'Inactive',
                str(user.leads_created_count),
                str(user.leads_assigned_count),
                _fmt_datetime(user.created_at),
            ])

        return {
            'title': 'Users Report',
            'description': 'Team directory with roles, account status and lead workload.',
            'headers': headers,
            'widths': widths,
            'rows': rows,
            'summary': summary,
            'filters': filters,
            'right_align': {5, 6},
            'center_align': {3, 4},
        }

    if export_type == 'institutions':
        type_filter = request.query_params.get('institution_type') or ''
        active_filter = _truthy_param(request.query_params.get('is_active'))

        queryset = Institution.objects.annotate(loan_count=Count('loans', distinct=True))
        if type_filter:
            queryset = queryset.filter(type=type_filter)
            filters.append(('Type', _choice_label(Institution.TYPE_CHOICES, type_filter)))
        if active_filter is not None:
            queryset = queryset.filter(is_active=active_filter)
            filters.append(('Status', 'Active' if active_filter else 'Inactive'))
        if search:
            queryset = queryset.filter(
                Q(institution_name__icontains=search)
                | Q(contact_person__icontains=search)
                | Q(contact_email__icontains=search)
            )
        queryset = _apply_dates(queryset, date_from, date_to).order_by('institution_name')

        summary = [
            ('Total Partners', queryset.count()),
            ('Banks', queryset.filter(type='bank').count()),
            ('NBFCs', queryset.filter(type='nbfc').count()),
            ('Active', queryset.filter(is_active=True).count()),
        ]

        headers = ['Name', 'Type', 'Contact Person', 'Email', 'Phone', 'Address', 'Active Loans', 'Status', 'Created At']
        widths = [130, 50, 92, 130, 72, 140, 52, 50, 82]
        rows = []
        for institution in queryset:
            rows.append([
                institution.institution_name,
                institution.get_type_display(),
                institution.contact_person or '-',
                institution.contact_email or '-',
                institution.contact_phone or '-',
                institution.address or '-',
                str(institution.loan_count),
                'Active' if institution.is_active else 'Inactive',
                _fmt_datetime(institution.created_at),
            ])

        return {
            'title': 'Banks & NBFCs Report',
            'description': 'Lending partner directory with contact details and active loan volume.',
            'headers': headers,
            'widths': widths,
            'rows': rows,
            'summary': summary,
            'filters': filters,
            'right_align': {6},
            'center_align': {1, 7},
        }

    if export_type == 'leads':
        status_filter = request.query_params.get('status') or ''
        priority_filter = request.query_params.get('priority') or ''
        product_filter = request.query_params.get('product') or ''
        source_filter = request.query_params.get('source') or ''
        assignment_filter = request.query_params.get('assignment') or ''

        queryset = Lead.objects.select_related('assigned_to', 'created_by')
        is_admin = user.role in ADMIN_ROLES
        if user.role == 'telecaller':
            queryset = queryset.filter(created_by=user)
            filters.append(('Scope', 'My leads'))
        elif not is_admin:
            queryset = queryset.filter(assigned_to=user)
            filters.append(('Scope', 'Assigned leads'))
        if status_filter:
            queryset = queryset.filter(status=status_filter)
            filters.append(('Status', _choice_label(Lead.STATUS_CHOICES, status_filter)))
        if priority_filter:
            queryset = queryset.filter(priority=priority_filter)
            filters.append(('Priority', _choice_label(Lead.PRIORITY_CHOICES, priority_filter)))
        if product_filter:
            queryset = queryset.filter(product=product_filter)
            filters.append(('Product', _choice_label(Lead.PRODUCT_CHOICES, product_filter)))
        if source_filter:
            queryset = queryset.filter(source=source_filter)
            filters.append(('Source', _choice_label(Lead.SOURCE_CHOICES, source_filter)))
        if assignment_filter == 'assigned':
            queryset = queryset.filter(assigned_to__isnull=False)
            filters.append(('Assignment', 'Assigned'))
        elif assignment_filter == 'unassigned':
            queryset = queryset.filter(assigned_to__isnull=True)
            filters.append(('Assignment', 'Unassigned'))
        if search:
            queryset = queryset.filter(
                Q(customer_name__icontains=search) | Q(mobile__icontains=search) | Q(email__icontains=search)
            )
        queryset = _apply_dates(queryset, date_from, date_to)

        summary = [
            ('Total Leads', queryset.count()),
            ('Converted', queryset.filter(status='converted').count()),
            ('Assigned', queryset.filter(assigned_to__isnull=False).count()),
            ('Unassigned', queryset.filter(assigned_to__isnull=True).count()),
        ]

        headers = [
            'Customer', 'Mobile', 'Email', 'Location', 'Product', 'Amount',
            'Source', 'Priority', 'Status', 'Assigned To', 'Created By', 'Created At',
        ]
        widths = [100, 66, 112, 72, 66, 66, 62, 46, 55, 82, 76, 80]
        rows = []
        for lead in queryset:
            rows.append([
                lead.customer_name,
                lead.mobile,
                lead.email or '-',
                lead.location or '-',
                lead.get_product_display() if lead.product else '-',
                _money(lead.loan_amount),
                lead.get_source_display(),
                lead.get_priority_display(),
                lead.get_status_display(),
                lead.assigned_to.name if lead.assigned_to else 'Unassigned',
                lead.created_by.name if lead.created_by else '-',
                _fmt_datetime(lead.created_at),
            ])

        if user.role == 'telecaller':
            report_title = 'My Leads Report'
            report_description = 'Leads you captured, with contact, source, priority and status details.'
        elif not is_admin:
            report_title = 'Assigned Leads Report'
            report_description = 'Leads assigned to you, with contact, source, priority and status details.'
        else:
            report_title = 'Leads Report'
            report_description = 'Lead pipeline with source, priority, owner and assignment details.'

        return {
            'title': report_title,
            'description': report_description,
            'headers': headers,
            'widths': widths,
            'rows': rows,
            'summary': summary,
            'filters': filters,
            'right_align': {5},
            'center_align': {7, 8},
        }

    return None


def _filename(export_type, extension):
    stamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    return f"{export_type}_report_{stamp}.{extension}"


# ---------------------------------------------------------------------------
# Activity log API
# ---------------------------------------------------------------------------

class ActivityLogListView(generics.ListAPIView):
    queryset = ActivityLog.objects.all()
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    filterset_fields = ['action', 'model_name', 'user']
    search_fields = ['description', 'model_name']


# ---------------------------------------------------------------------------
# Excel export
# ---------------------------------------------------------------------------

class ExportExcelView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        export_type = request.query_params.get('type', 'loans')
        if export_type not in _allowed_report_types(request.user):
            return Response(
                {'error': 'You do not have access to this report'},
                status=status.HTTP_403_FORBIDDEN,
            )
        report = _report_spec(export_type, request)
        if not report:
            return Response({'error': 'Invalid export type'}, status=status.HTTP_400_BAD_REQUEST)

        wb = Workbook()
        ws = wb.active
        ws.title = export_type.title()
        ws.sheet_view.showGridLines = False

        headers = report['headers']
        last_column = len(headers)

        navy_fill = PatternFill('solid', fgColor='0F172A')
        indigo_fill = PatternFill('solid', fgColor='4F46E5')
        light_fill = PatternFill('solid', fgColor='EEF2FF')
        stripe_fill = PatternFill('solid', fgColor='F8FAFC')
        thin_border = Border(
            left=Side(style='thin', color='E2E8F0'),
            right=Side(style='thin', color='E2E8F0'),
            top=Side(style='thin', color='E2E8F0'),
            bottom=Side(style='thin', color='E2E8F0'),
        )

        # Branded header
        ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=last_column)
        company_cell = ws.cell(row=1, column=1, value=COMPANY_NAME)
        company_cell.font = Font(bold=True, color='FFFFFF', size=16)
        company_cell.fill = navy_fill
        company_cell.alignment = Alignment(horizontal='left', vertical='center', indent=1)
        ws.row_dimensions[1].height = 32

        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=last_column)
        tagline_cell = ws.cell(row=2, column=1, value=COMPANY_TAGLINE)
        tagline_cell.font = Font(color='CBD5E1', size=9)
        tagline_cell.fill = navy_fill
        tagline_cell.alignment = Alignment(horizontal='left', vertical='center', indent=1)
        ws.row_dimensions[2].height = 18

        ws.merge_cells(start_row=3, start_column=1, end_row=3, end_column=last_column)
        title_cell = ws.cell(row=3, column=1, value=report['title'])
        title_cell.font = Font(bold=True, color='0F172A', size=14)
        title_cell.alignment = Alignment(horizontal='left', vertical='center', indent=1)
        ws.row_dimensions[3].height = 26

        meta_parts = [f"Generated: {datetime.now().strftime('%d %b %Y, %I:%M %p')}"]
        meta_parts += [f"{label}: {value}" for label, value in report['filters']]
        ws.merge_cells(start_row=4, start_column=1, end_row=4, end_column=last_column)
        meta_cell = ws.cell(row=4, column=1, value='   |   '.join(meta_parts))
        meta_cell.font = Font(color='64748B', size=9)
        meta_cell.alignment = Alignment(horizontal='left', vertical='center', indent=1, wrap_text=True)
        ws.row_dimensions[4].height = 20

        summary_text = '     |     '.join(f"{label}: {value}" for label, value in report['summary'])
        ws.merge_cells(start_row=5, start_column=1, end_row=5, end_column=last_column)
        summary_cell = ws.cell(row=5, column=1, value=summary_text)
        summary_cell.font = Font(bold=True, color='3730A3', size=10)
        summary_cell.fill = light_fill
        summary_cell.alignment = Alignment(horizontal='left', vertical='center', indent=1, wrap_text=True)
        ws.row_dimensions[5].height = 24

        header_row = 6
        for index, header in enumerate(headers, start=1):
            cell = ws.cell(row=header_row, column=index, value=header)
            cell.font = Font(bold=True, color='FFFFFF', size=10)
            cell.fill = indigo_fill
            cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
            cell.border = thin_border
        ws.row_dimensions[header_row].height = 26

        for row_index, row in enumerate(report['rows'], start=header_row + 1):
            for column_index, value in enumerate(row, start=1):
                cell = ws.cell(row=row_index, column=column_index, value=value)
                cell.font = Font(color='334155', size=9)
                cell.alignment = Alignment(
                    horizontal='right' if (column_index - 1) in report['right_align']
                    else 'center' if (column_index - 1) in report['center_align']
                    else 'left',
                    vertical='center',
                    wrap_text=True,
                )
                cell.border = thin_border
                if (row_index - header_row) % 2 == 0:
                    cell.fill = stripe_fill
            ws.row_dimensions[row_index].height = 22

        if report['rows']:
            ws.auto_filter.ref = f"A{header_row}:{get_column_letter(last_column)}{header_row + len(report['rows'])}"
        ws.freeze_panes = f"A{header_row + 1}"

        for index, header in enumerate(headers, start=1):
            longest = len(str(header))
            for row in report['rows']:
                longest = max(longest, len(str(row[index - 1])))
            ws.column_dimensions[get_column_letter(index)].width = min(max(longest + 3, 11), 38)

        ws.page_setup.orientation = 'landscape'
        ws.page_setup.fitToWidth = 1
        ws.page_setup.fitToHeight = 0
        ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
        ws.print_title_rows = f'1:{header_row}'

        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = f'attachment; filename="{_filename(export_type, "xlsx")}"'
        wb.save(response)
        return response


# ---------------------------------------------------------------------------
# PDF export
# ---------------------------------------------------------------------------

def _draw_pdf_page(canvas, doc):
    width, height = landscape(A4)
    band_height = 62

    canvas.saveState()

    canvas.setFillColor(BRAND_NAVY)
    canvas.rect(0, height - band_height, width, band_height, stroke=0, fill=1)
    canvas.setFillColor(BRAND_INDIGO)
    canvas.rect(0, height - band_height, width, 4, stroke=0, fill=1)

    canvas.setFillColor(colors.white)
    canvas.setFont('Helvetica-Bold', 17)
    canvas.drawString(14 * mm, height - 27, COMPANY_NAME)

    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(colors.HexColor('#CBD5E1'))
    canvas.drawString(14 * mm, height - 41, COMPANY_TAGLINE)

    canvas.setFont('Helvetica', 8)
    canvas.drawRightString(width - 14 * mm, height - 27, f"Generated: {datetime.now().strftime('%d %b %Y, %I:%M %p')}")
    canvas.drawRightString(width - 14 * mm, height - 41, f"Page {canvas.getPageNumber()}")

    canvas.setStrokeColor(BRAND_BORDER)
    canvas.setLineWidth(0.6)
    canvas.line(14 * mm, 28, width - 14 * mm, 28)

    canvas.setFillColor(BRAND_MUTED)
    canvas.setFont('Helvetica', 7)
    canvas.drawString(14 * mm, 17, f"{COMPANY_NAME} | Confidential business report")
    canvas.drawRightString(width - 14 * mm, 17, f"Page {canvas.getPageNumber()}")

    canvas.restoreState()


def _pdf_table(report):
    styles = getSampleStyleSheet()
    base_cell = ParagraphStyle(
        'ReportCell',
        parent=styles['BodyText'],
        fontName='Helvetica',
        fontSize=6.6,
        leading=8.1,
        textColor=colors.HexColor('#334155'),
    )
    right_cell = ParagraphStyle('ReportCellRight', parent=base_cell, alignment=TA_RIGHT)
    center_cell = ParagraphStyle('ReportCellCenter', parent=base_cell, alignment=TA_CENTER)
    header_style = ParagraphStyle(
        'ReportHeader',
        parent=base_cell,
        fontName='Helvetica-Bold',
        fontSize=6.8,
        leading=8.4,
        textColor=colors.white,
        alignment=TA_CENTER,
    )

    header_row = [Paragraph(escape(str(label)), header_style) for label in report['headers']]
    body_rows = []
    for row in report['rows']:
        body_row = []
        for index, value in enumerate(row):
            if index in report['right_align']:
                cell_style = right_cell
            elif index in report['center_align']:
                cell_style = center_cell
            else:
                cell_style = base_cell
            body_row.append(Paragraph(escape(str(value)), cell_style))
        body_rows.append(body_row)

    data = [header_row] + body_rows
    available_width = landscape(A4)[0] - 28 * mm
    total_width = sum(report['widths'])
    column_widths = [width * available_width / total_width for width in report['widths']]

    table = Table(data, colWidths=column_widths, repeatRows=1)
    table_style = [
        ('BACKGROUND', (0, 0), (-1, 0), BRAND_NAVY),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.4, BRAND_BORDER),
        ('BOX', (0, 0), (-1, -1), 0.8, colors.HexColor('#CBD5E1')),
        ('LEFTPADDING', (0, 0), (-1, -1), 3.5),
        ('RIGHTPADDING', (0, 0), (-1, -1), 3.5),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, 0), 6),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
    ]
    for row_index in range(1, len(data)):
        if row_index % 2 == 0:
            table_style.append(('BACKGROUND', (0, row_index), (-1, row_index), colors.HexColor('#F8FAFC')))
    table.setStyle(TableStyle(table_style))
    return table


class ExportPDFView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        export_type = request.query_params.get('type', 'loans')
        if export_type not in _allowed_report_types(request.user):
            return Response(
                {'error': 'You do not have access to this report'},
                status=status.HTTP_403_FORBIDDEN,
            )
        report = _report_spec(export_type, request)
        if not report:
            return Response({'error': 'Invalid export type'}, status=status.HTTP_400_BAD_REQUEST)

        buffer = BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=landscape(A4),
            leftMargin=14 * mm,
            rightMargin=14 * mm,
            topMargin=85,
            bottomMargin=40,
            title=report['title'],
            author=COMPANY_NAME,
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Title'],
            fontName='Helvetica-Bold',
            fontSize=17,
            leading=20,
            textColor=BRAND_NAVY,
            alignment=TA_LEFT,
            spaceAfter=3,
        )
        subtitle_style = ParagraphStyle(
            'ReportSubtitle',
            parent=styles['BodyText'],
            fontName='Helvetica',
            fontSize=8.5,
            leading=11,
            textColor=BRAND_MUTED,
            spaceAfter=8,
        )
        meta_style = ParagraphStyle(
            'ReportMeta',
            parent=styles['BodyText'],
            fontName='Helvetica',
            fontSize=7.5,
            leading=10,
            textColor=colors.HexColor('#475569'),
            spaceAfter=8,
        )
        summary_value = ParagraphStyle(
            'SummaryValue',
            parent=styles['BodyText'],
            fontName='Helvetica-Bold',
            fontSize=12,
            leading=14,
            textColor=BRAND_NAVY,
            alignment=TA_LEFT,
        )
        empty_style = ParagraphStyle(
            'ReportEmpty',
            parent=styles['BodyText'],
            fontName='Helvetica-Oblique',
            fontSize=9,
            leading=12,
            textColor=BRAND_MUTED,
        )

        elements = [
            Paragraph(escape(report['title']), title_style),
            Paragraph(escape(report['description']), subtitle_style),
        ]

        meta_parts = [f"<b>Generated:</b> {datetime.now().strftime('%d %b %Y, %I:%M %p')}"]
        meta_parts += [f"<b>{escape(label)}:</b> {escape(str(value))}" for label, value in report['filters']]
        meta_parts.append(f"<b>Records:</b> {len(report['rows'])}")
        elements.append(Paragraph(' &nbsp;|&nbsp; '.join(meta_parts), meta_style))

        summary_data = [[
            Paragraph(
                f"<font color='#64748B' size='6.3'><b>{escape(str(label)).upper()}</b></font>"
                f"<br/><font color='#0F172A' size='12'><b>{escape(str(value))}</b></font>",
                summary_value,
            )
            for label, value in report['summary']
        ]]
        summary_table = Table(summary_data, colWidths=[(landscape(A4)[0] - 28 * mm) / len(report['summary'])] * len(report['summary']))
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, -1), BRAND_LIGHT),
            ('BOX', (0, 0), (-1, -1), 0.6, colors.HexColor('#C7D2FE')),
            ('INNERGRID', (0, 0), (-1, -1), 2, colors.white),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 10),
            ('RIGHTPADDING', (0, 0), (-1, -1), 10),
            ('TOPPADDING', (0, 0), (-1, -1), 8),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ]))
        elements.append(summary_table)
        elements.append(Spacer(1, 12))

        if report['rows']:
            elements.append(_pdf_table(report))
        else:
            elements.append(Paragraph('No records match the selected filters.', empty_style))

        doc.build(elements, onFirstPage=_draw_pdf_page, onLaterPages=_draw_pdf_page)
        buffer.seek(0)

        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{_filename(export_type, "pdf")}"'
        return response
