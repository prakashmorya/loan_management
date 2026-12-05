from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from apps.institutions.models import Institution
from apps.loans.models import Customer, LoanApplication, LoanStatusHistory, LoanNote
from apps.shared.models import ActivityLog
from datetime import date, timedelta
import random

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed database with comprehensive sample data'

    def handle(self, *args, **kwargs):
        self.stdout.write('Seeding data...')

        if User.objects.count() > 1:
            self.stdout.write(self.style.WARNING('Data already exists, skipping...'))
            return

        self._create_users()
        self._create_institutions()
        self._create_customers()
        self._create_loans()
        self._create_activity_logs()

        self.stdout.write(self.style.SUCCESS('Seed data complete!'))
        self.stdout.write('')
        self.stdout.write('Login Credentials:')
        self.stdout.write('  Super Admin: superadmin@loanmgmt.com / SuperAdmin@123')
        self.stdout.write('  Admin:       admin@loanmgmt.com / Admin@123')
        self.stdout.write('  Employee 1:  emp1@loanmgmt.com / Emp@123')
        self.stdout.write('  Employee 2:  emp2@loanmgmt.com / Emp@123')
        self.stdout.write('  Employee 3:  emp3@loanmgmt.com / Emp@123')

    def _create_users(self):
        super_admin = User.objects.create_superuser(
            email='superadmin@loanmgmt.com',
            name='Super Admin',
            phone='9999999998',
            password='SuperAdmin@123',
        )
        super_admin.role = 'super_admin'
        super_admin.save()

        admin = User.objects.create_superuser(
            email='admin@loanmgmt.com',
            name='Admin User',
            phone='9999999999',
            password='Admin@123',
        )
        admin.role = 'admin'
        admin.save()

        employees_data = [
            {'email': 'emp1@loanmgmt.com', 'name': 'Rahul Sharma', 'phone': '9876543210'},
            {'email': 'emp2@loanmgmt.com', 'name': 'Priya Patel', 'phone': '9876543211'},
            {'email': 'emp3@loanmgmt.com', 'name': 'Amit Verma', 'phone': '9876543212'},
        ]

        self.employees = []
        for e in employees_data:
            emp = User.objects.create_user(
                email=e['email'],
                name=e['name'],
                phone=e['phone'],
                password='Emp@123',
                role='employee',
            )
            self.employees.append(emp)

        self.admin = admin
        self.super_admin = super_admin
        self.stdout.write(self.style.SUCCESS('Users created'))

    def _create_institutions(self):
        institutions_data = [
            {'name': 'State Bank of India', 'type': 'bank', 'person': 'Rajan Kulkarni', 'email': 'sbi.hq@bank.com', 'phone': '1800112211'},
            {'name': 'HDFC Bank', 'type': 'bank', 'person': 'Priya Mehta', 'email': 'hdfc.corp@bank.com', 'phone': '1800226622'},
            {'name': 'ICICI Bank', 'type': 'bank', 'person': 'Vikram Sheth', 'email': 'icici.loans@bank.com', 'phone': '1800337733'},
            {'name': 'Axis Bank', 'type': 'bank', 'person': 'Sneha Reddy', 'email': 'axis.home@bank.com', 'phone': '1800448844'},
            {'name': 'Kotak Mahindra', 'type': 'bank', 'person': 'Arun Nair', 'email': 'kotak.loans@bank.com', 'phone': '1800559955'},
            {'name': 'Yes Bank', 'type': 'bank', 'person': 'Neha Joshi', 'email': 'yes.retail@bank.com', 'phone': '1800661166'},
            {'name': 'Bank of Baroda', 'type': 'bank', 'person': 'Sunil Yadav', 'email': 'bob.loans@bank.com', 'phone': '1800772277'},
            {'name': 'Punjab National Bank', 'type': 'bank', 'person': 'Deepak Gupta', 'email': 'pnb.credit@bank.com', 'phone': '1800883388'},
            {'name': 'Bajaj Finserv', 'type': 'nbfc', 'person': 'Rohit Agarwal', 'email': 'bajaj.loans@nbfc.com', 'phone': '1800994499'},
            {'name': 'Tata Capital', 'type': 'nbfc', 'person': 'Meera Iyer', 'email': 'tatacap.housing@nbfc.com', 'phone': '1800115500'},
            {'name': 'Aditya Birla Capital', 'type': 'nbfc', 'person': 'Karan Singh', 'email': 'abc.loans@nbfc.com', 'phone': '1800226600'},
            {'name': 'HDB Financial Services', 'type': 'nbfc', 'person': 'Pooja Desai', 'email': 'hdb.services@nbfc.com', 'phone': '1800337700'},
            {'name': 'LIC Housing Finance', 'type': 'nbfc', 'person': 'Manoj Tiwari', 'email': 'lichfl.home@nbfc.com', 'phone': '1800448800'},
            {'name': 'IIFL Finance', 'type': 'nbfc', 'person': 'Anita Sharma', 'email': 'iifl.gold@nbfc.com', 'phone': '1800559900'},
            {'name': 'Muthoot Finance', 'type': 'nbfc', 'person': 'George Mathew', 'email': 'muthoot.gold@nbfc.com', 'phone': '1800661100'},
        ]

        self.institutions = []
        for inst in institutions_data:
            obj = Institution.objects.create(
                institution_name=inst['name'],
                type=inst['type'],
                contact_person=inst['person'],
                contact_email=inst['email'],
                contact_phone=inst['phone'],
                address=f"Head Office, {inst['name']} Tower, Mumbai - 400001",
                is_active=True,
            )
            self.institutions.append(obj)

        self.stdout.write(self.style.SUCCESS('Institutions created'))

    def _create_customers(self):
        customers_data = [
            {'name': 'Amit Kumar', 'mobile': '9000000001', 'emp': 'salaried', 'income': 600000, 'city': 'Bangalore', 'aadhaar': '1234 5678 9012', 'pan': 'ABCDE1234F'},
            {'name': 'Sunita Verma', 'mobile': '9000000002', 'emp': 'self_employed', 'income': 1200000, 'city': 'Mumbai', 'aadhaar': '2345 6789 0123', 'pan': 'BCDEF2345G'},
            {'name': 'Vijay Singh', 'mobile': '9000000003', 'emp': 'business', 'income': 2000000, 'city': 'Delhi', 'aadhaar': '3456 7890 1234', 'pan': 'CDEFG3456H'},
            {'name': 'Neha Gupta', 'mobile': '9000000004', 'emp': 'salaried', 'income': 800000, 'city': 'Pune', 'aadhaar': '4567 8901 2345', 'pan': 'DEFGH4567I'},
            {'name': 'Rajesh Iyer', 'mobile': '9000000005', 'emp': 'professional', 'income': 1500000, 'city': 'Chennai', 'aadhaar': '5678 9012 3456', 'pan': 'EFGHI5678J'},
            {'name': 'Pooja Reddy', 'mobile': '9000000006', 'emp': 'salaried', 'income': 450000, 'city': 'Hyderabad', 'aadhaar': '6789 0123 4567', 'pan': 'FGHIJ6789K'},
            {'name': 'Arun Nair', 'mobile': '9000000007', 'emp': 'business', 'income': 3000000, 'city': 'Kochi', 'aadhaar': '7890 1234 5678', 'pan': 'GHIJK7890L'},
            {'name': 'Meena Joshi', 'mobile': '9000000008', 'emp': 'self_employed', 'income': 900000, 'city': 'Jaipur', 'aadhaar': '8901 2345 6789', 'pan': 'HIJKL8901M'},
            {'name': 'Karan Mehta', 'mobile': '9000000009', 'emp': 'salaried', 'income': 720000, 'city': 'Ahmedabad', 'aadhaar': '9012 3456 7890', 'pan': 'IJKLM9012N'},
            {'name': 'Divya Jain', 'mobile': '9000000010', 'emp': 'professional', 'income': 1800000, 'city': 'Bangalore', 'aadhaar': '1111 2222 3333', 'pan': 'JKLMN1112O'},
            {'name': 'Suresh Patil', 'mobile': '9000000011', 'emp': 'salaried', 'income': 550000, 'city': 'Pune', 'aadhaar': '2222 3333 4444', 'pan': 'KLMNO2223P'},
            {'name': 'Anjali Deshmukh', 'mobile': '9000000012', 'emp': 'business', 'income': 2500000, 'city': 'Nagpur', 'aadhaar': '3333 4444 5555', 'pan': 'LMNOP3334Q'},
            {'name': 'Ravi Shankar', 'mobile': '9000000013', 'emp': 'self_employed', 'income': 1100000, 'city': 'Bangalore', 'aadhaar': '4444 5555 6666', 'pan': 'MNOPQ4445R'},
            {'name': 'Kavita Bhatia', 'mobile': '9000000014', 'emp': 'salaried', 'income': 950000, 'city': 'Delhi', 'aadhaar': '5555 6666 7777', 'pan': 'NOPQR5556S'},
            {'name': 'Gaurav Saxena', 'mobile': '9000000015', 'emp': 'professional', 'income': 2200000, 'city': 'Mumbai', 'aadhaar': '6666 7777 8888', 'pan': 'OPQRS6667T'},
            {'name': 'Lakshmi Nair', 'mobile': '9000000016', 'emp': 'salaried', 'income': 380000, 'city': 'Thiruvananthapuram', 'aadhaar': '7777 8888 9999', 'pan': 'PQRST7778U'},
            {'name': 'Mohan Das', 'mobile': '9000000017', 'emp': 'business', 'income': 5000000, 'city': 'Kolkata', 'aadhaar': '8888 9999 0000', 'pan': 'QRSTU8889V'},
            {'name': 'Ishita Ghosh', 'mobile': '9000000018', 'emp': 'self_employed', 'income': 750000, 'city': 'Kolkata', 'aadhaar': '9999 0000 1111', 'pan': 'RSTUV9990W'},
            {'name': 'Dinesh Chauhan', 'mobile': '9000000019', 'emp': 'salaried', 'income': 680000, 'city': 'Surat', 'aadhaar': '1212 3434 5656', 'pan': 'STUVW1213X'},
            {'name': 'Swati Pandey', 'mobile': '9000000020', 'emp': 'professional', 'income': 1600000, 'city': 'Lucknow', 'aadhaar': '2323 4545 6767', 'pan': 'TUVWX2324Y'},
        ]

        self.customers = []
        for i, c in enumerate(customers_data):
            emp = self.employees[i % len(self.employees)]
            cust = Customer.objects.create(
                customer_name=c['name'],
                mobile=c['mobile'],
                email=f"{c['name'].lower().replace(' ', '.').replace("'", '')}@email.com",
                address=f"{i+1}, {['MG Road', 'Civil Lines', 'Ring Road', 'Lake View', 'Green Park', 'Sector 9', 'Sadar Bazaar', 'Banjara Hills', 'Marine Drive', 'Jubilee Hills', 'Koregaon Park', 'Shivaji Nagar', 'Indiranagar', 'Connaught Place', 'Bandra West', 'Fort Kochi', 'Salt Lake City', 'Park Street', 'Adajan', 'Gomti Nagar'][i]}, {c['city']}",
                aadhaar_number=c['aadhaar'],
                pan_number=c['pan'],
                employment_type=c['emp'],
                income=c['income'],
                created_by=emp,
            )
            self.customers.append(cust)

        self.stdout.write(self.style.SUCCESS('Customers created'))

    def _create_loans(self):
        today = date.today()
        statuses = ['pending', 'in_review', 'approved', 'rejected', 'disbursed', 'closed']
        status_weights = [15, 20, 20, 10, 25, 10]
        products = ['home_loan', 'personal_loan', 'business_loan', 'car_loan', 'education_loan', 'gold_loan', 'mortgage_loan']
        product_loan_types = {
            'home_loan': 'Home Loan',
            'personal_loan': 'Personal Loan',
            'business_loan': 'Business Loan',
            'car_loan': 'Car Loan',
            'education_loan': 'Education Loan',
            'gold_loan': 'Gold Loan',
            'mortgage_loan': 'Mortgage Loan',
        }
        sourcings = ['direct', 'dsa', 'reference', 'online']
        cities = ['Bangalore', 'Mumbai', 'Delhi', 'Chennai', 'Pune', 'Hyderabad', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow']
        sales_managers = ['Anil Kumar', 'Suresh Rao', 'Deepa Menon', 'Vikram Singh', 'Kavita Sharma']
        rms = ['Rajiv', 'Sneha', 'Varun', 'Nisha', 'Akash']
        loan_amount_ranges = {
            'home_loan': (1500000, 10000000),
            'personal_loan': (100000, 1500000),
            'business_loan': (500000, 5000000),
            'car_loan': (300000, 3000000),
            'education_loan': (200000, 2000000),
            'gold_loan': (50000, 1000000),
            'mortgage_loan': (2000000, 15000000),
        }
        tenure_ranges = {
            'home_loan': [120, 180, 240, 300],
            'personal_loan': [12, 24, 36, 48, 60],
            'business_loan': [36, 48, 60, 84, 120],
            'car_loan': [36, 48, 60, 72, 84],
            'education_loan': [24, 36, 48, 60, 84],
            'gold_loan': [6, 12, 18, 24, 36],
            'mortgage_loan': [120, 180, 240, 300],
        }
        interest_ranges = {
            'home_loan': (7.5, 10.5),
            'personal_loan': (10.5, 18.0),
            'business_loan': (9.0, 15.0),
            'car_loan': (8.0, 12.0),
            'education_loan': (8.5, 13.0),
            'gold_loan': (7.0, 12.0),
            'mortgage_loan': (8.0, 11.0),
        }

        self.loans = []
        for i in range(60):
            cust = random.choice(self.customers)
            bank = random.choice(self.institutions)
            emp = random.choice(self.employees)
            product = random.choice(products)
            min_amt, max_amt = loan_amount_ranges[product]
            status = random.choices(statuses, weights=status_weights, k=1)[0]
            days_ago = random.randint(1, 120)
            sourcing = random.choice(sourcings)

            loan_amount = random.randint(min_amt, max_amt)
            valuation_ranges = {
                'home_loan': (loan_amount * 1.2, loan_amount * 2.0),
                'mortgage_loan': (loan_amount * 1.0, loan_amount * 1.8),
            }
            if product in valuation_ranges:
                v_min, v_max = valuation_ranges[product]
                valuation = random.randint(int(v_min), int(v_max))
            elif product == 'gold_loan':
                valuation = loan_amount
            else:
                valuation = loan_amount

            cibil = random.randint(650, 850)
            if status == 'rejected':
                cibil = random.randint(550, 700)

            sales_manager = random.choice(sales_managers)
            rm = random.choice(rms)

            status_remarks = {
                'pending': 'Application submitted, awaiting review',
                'in_review': 'Under verification by credit team',
                'approved': 'Loan approved after thorough verification',
                'rejected': f'Application rejected due to low CIBIL score ({cibil})',
                'disbursed': f'Loan disbursed to customer account via {bank.institution_name}',
                'closed': 'Loan closed successfully with all repayments completed',
            }

            vehicle_no = ''
            if product == 'car_loan':
                vehicle_no = f"KA{random.randint(10, 99)}{random.choice(['AB', 'CD', 'EF', 'GH', 'JK'])}{random.randint(1000, 9999)}"

            loan = LoanApplication.objects.create(
                login_date=today - timedelta(days=days_ago),
                los_app_id=f"LOS{2024}{1000+i:04d}",
                location=random.choice(cities),
                contact_no=cust.mobile,
                product=product,
                customer=cust,
                bank_nbfc=bank,
                loan_type=product_loan_types[product],
                loan_amount=loan_amount,
                tenure=random.choice(tenure_ranges[product]),
                interest_rate=round(random.uniform(*interest_ranges[product]), 2),
                valuation=valuation,
                cibil=cibil,
                cross_sell=random.choice(['', 'Insurance', 'Mutual Funds', 'Credit Card', 'Insurance + Credit Card']),
                insurance=random.choice(['Yes', 'No']),
                vehicle_no=vehicle_no,
                sales_manager=sales_manager,
                rm=rm,
                status=status,
                remarks=status_remarks.get(status, ''),
                created_by=emp,
                sourcing=sourcing,
            )

            self._create_status_history(loan, status, days_ago, today)
            if random.random() > 0.5:
                self._create_notes(loan, status)
            self.loans.append(loan)

        self.stdout.write(self.style.SUCCESS(f'{len(self.loans)} Loan applications created'))
        self.stdout.write(self.style.SUCCESS(f'  Pending: {sum(1 for l in self.loans if l.status == "pending")}'))
        self.stdout.write(self.style.SUCCESS(f'  In Review: {sum(1 for l in self.loans if l.status == "in_review")}'))
        self.stdout.write(self.style.SUCCESS(f'  Approved: {sum(1 for l in self.loans if l.status == "approved")}'))
        self.stdout.write(self.style.SUCCESS(f'  Rejected: {sum(1 for l in self.loans if l.status == "rejected")}'))
        self.stdout.write(self.style.SUCCESS(f'  Disbursed: {sum(1 for l in self.loans if l.status == "disbursed")}'))
        self.stdout.write(self.style.SUCCESS(f'  Closed: {sum(1 for l in self.loans if l.status == "closed")}'))

    def _create_status_history(self, loan, final_status, days_ago, today):
        status_flow = ['pending', 'in_review', 'approved', 'disbursed', 'closed']
        entry_point = status_flow.index('pending')
        exit_point = status_flow.index(final_status) if final_status in status_flow else entry_point

        if final_status == 'rejected':
            reject_day = random.randint(3, max(3, days_ago - 1))
            LoanStatusHistory.objects.create(
                loan=loan,
                old_status=None,
                new_status='pending',
                changed_by=self.employees[0],
                remarks='Application submitted',
                changed_at=today - timedelta(days=days_ago),
            )
            LoanStatusHistory.objects.create(
                loan=loan,
                old_status='pending',
                new_status='in_review',
                changed_by=self.admin,
                remarks='Sent for review',
                changed_at=today - timedelta(days=days_ago - 2),
            )
            LoanStatusHistory.objects.create(
                loan=loan,
                old_status='in_review',
                new_status='rejected',
                changed_by=self.admin,
                remarks=loan.remarks or 'Application rejected',
                changed_at=today - timedelta(days=reject_day),
            )
            return

        for step_idx in range(entry_point, exit_point + 1):
            current_status = status_flow[step_idx]
            old_status = status_flow[step_idx - 1] if step_idx > entry_point else None
            days_offset = days_ago - (step_idx * random.randint(2, 7))
            days_offset = max(0, days_offset)

            remarks_map = {
                'pending': 'Application submitted',
                'in_review': 'Sent for verification',
                'approved': 'Approved by credit committee',
                'disbursed': 'Amount disbursed to customer',
                'closed': 'Loan closed successfully',
            }

            changed_by = random.choice([self.admin, random.choice(self.employees)])

            LoanStatusHistory.objects.create(
                loan=loan,
                old_status=old_status,
                new_status=current_status,
                changed_by=changed_by,
                remarks=remarks_map.get(current_status, ''),
                changed_at=today - timedelta(days=days_offset),
            )

    def _create_notes(self, loan, status):
        note_templates = {
            'pending': [
                'Customer called to check application status. Informed about documents.',
                'Documents verified. Awaiting credit team review.',
                'Customer submitted all required documents.',
            ],
            'in_review': [
                'Credit team requested additional income documents.',
                'Property documents under verification from legal team.',
                'Customer employment verification completed. Positive feedback.',
                'Bank statement analysis in progress.',
            ],
            'approved': [
                'Sanction letter issued to customer.',
                'Customer has accepted the sanction terms.',
                'Disbursement checklist completed. Awaiting signature.',
            ],
            'rejected': [
                'Customer called to discuss rejection reasons.',
                'Explained rejection due to eligibility criteria.',
                'Customer may reapply after 6 months.',
            ],
            'disbursed': [
                'Loan amount credited to customer account successfully.',
                'EMI mandate set up. First due date noted.',
                'Welcome kit dispatched to customer.',
            ],
            'closed': [
                'Final settlement letter issued.',
                'No due certificate provided to customer.',
                'Property documents returned to customer.',
            ],
        }

        templates = note_templates.get(status, note_templates['pending'])
        num_notes = random.randint(1, 3)
        for _ in range(num_notes):
            LoanNote.objects.create(
                loan=loan,
                note=random.choice(templates),
                created_by=random.choice([self.admin, loan.created_by]),
            )

    def _create_activity_logs(self):
        actions = ['create', 'update', 'status_change', 'login']
        models = ['LoanApplication', 'Customer', 'User']

        for _ in range(50):
            loan = random.choice(self.loans) if hasattr(self, 'loans') and self.loans else None
            ActivityLog.objects.create(
                user=random.choice([self.admin, self.super_admin] + self.employees),
                action=random.choice(actions),
                model_name=random.choice(models),
                object_id=str(random.randint(1, 100)),
                description='Sample activity log entry for seeding',
                ip_address=f"192.168.1.{random.randint(1, 255)}",
            )
        self.stdout.write(self.style.SUCCESS('Activity logs created'))
