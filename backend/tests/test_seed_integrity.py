import copy, importlib.util, json, re, sys, unittest
import xml.etree.ElementTree as ET
from pathlib import Path
BACKEND=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BACKEND.parent/'supabase/scripts'))
from malaysia_data import DATA
from schema_contract import dictionary, validate_data, ROOT
from generate_schema import generate

class SeedIntegrityTests(unittest.TestCase):
    def test_contract_and_all_foreign_keys(self):
        validate_data(DATA)
        c=dictionary()
        self.assertEqual((len(c),sum(map(len,c.values()))),(19,129))
        self.assertEqual(sum(bool(f['ref']) for fs in c.values() for f in fs.values()),29)

    def test_invalid_data_is_rejected(self):
        for table,field,value in [('Users','user_id','UID00101'),('Products','product_id','PRO1001'),('CartItems','line_revision','LRV00001'),('Orders','buyer_id','UID9999'),('Notifications','message','x'*121),('Payments','amount','1.001'),('Addresses','is_default','yes'),('Users','created_at','2026-10-01'),('ReportsDisputes','case_status','UNDER_REVIEW')]:
            with self.subTest(table=table,field=field):
                data=copy.deepcopy(DATA);data[table][0][field]=value
                with self.assertRaises(ValueError):validate_data(data)
        data=copy.deepcopy(DATA);del data['OrderItems'][0]['product_title_snapshot']
        with self.assertRaises(ValueError):validate_data(data)

    def test_repeated_redemption_is_rejected(self):
        data=copy.deepcopy(DATA)
        data['OfferRedemptions'].append(dict(order_item_id='OIT1002',offer_id='OFR1001'))
        with self.assertRaises(ValueError):validate_data(data)

    @unittest.skipUnless((ROOT/'codex_materials/docs').is_dir(), 'Documentation excluded from source-only package')
    def test_generated_ddl_and_erd_match(self):
        ddl,erd=generate()
        self.assertEqual(ddl,(BACKEND.parent/'supabase/scripts/001_schema.sql').read_text(encoding='utf-8'))
        self.assertEqual(erd,(ROOT/'codex_materials/docs/diagrams/mermaid/SecondLife_ERD.mmd').read_text(encoding='utf-8'))
        self.assertEqual(ddl.count('CREATE TABLE '),19)
        self.assertEqual(ddl.count('ON DELETE RESTRICT'),29)
        self.assertNotIn('CREATE TABLE IF NOT EXISTS',ddl)
        for required in ['^PROD[0-9]{4}$','^CLR[0-9]{4}$','remarks varchar(120)','uq_cartitems_line_revision']:self.assertIn(required,ddl)

    @unittest.skipUnless((ROOT/'codex_materials/docs').is_dir(), 'Documentation excluded from source-only package')
    def test_uml_fields_and_types(self):
        sources=[]
        for filename in ['UML Class.drawio','UML Class.drawio.xml']:
            root=ET.parse(ROOT/'codex_materials/docs/diagrams/drawio'/filename)
            source=next(json.loads(n.attrib['mermaidData'])['data'] for n in root.iter() if 'mermaidData' in n.attrib)
            sources.append(source)
            classes={name:dict(re.findall(r'([a-z_]+): ([^\n]+)',body)) for name,body in re.findall(r'class (\w+) \{(.*?)\}',source,re.S)}
            self.assertEqual(classes,{t:{n:f['kind'] for n,f in fs.items()} for t,fs in dictionary().items()})
        self.assertEqual(*sources)

    @unittest.skipUnless((ROOT/'codex_materials/docs').is_dir(), 'Documentation excluded from source-only package')
    def test_report_and_sample_json(self):
        report=(ROOT/'codex_materials/docs/latest_report_mini_project.md').read_text(encoding='utf-8')
        self.assertIn((ROOT/'supabase/schema/latest_Data_Dictionary.md').read_text(encoding='utf-8').strip(),report)
        self.assertIn('diagrams/images/UML Class Diagram.jpg',report)
        self.assertEqual(json.loads((ROOT/'supabase/data_dictionary_samples.json').read_text(encoding='utf-8'))['tables'],DATA)

    def test_runner_preflight(self):
        spec=importlib.util.spec_from_file_location('seed_runner',BACKEND.parent/'supabase/scripts/002_seed_malaysia.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);module.validate_data()

    def test_payment_totals_and_receipts(self):
        from decimal import Decimal
        for order in DATA['Orders']:
            items=[r for r in DATA['OrderItems'] if r['order_id']==order['order_id']]
            self.assertTrue(items)
            payment=next(r for r in DATA['Payments'] if r['order_id']==order['order_id'])
            self.assertEqual(Decimal(payment['amount']),sum(Decimal(r['unit_price_snapshot'])*int(r['quantity']) for r in items))
            if order['order_status']=='COMPLETED':
                delivery=next(r for r in DATA['Deliveries'] if r['order_id']==order['order_id'])
                self.assertTrue(delivery['receipt_confirmed_at'])
                self.assertEqual(payment['payment_status'],'SUCCESS')

if __name__=='__main__':unittest.main()
