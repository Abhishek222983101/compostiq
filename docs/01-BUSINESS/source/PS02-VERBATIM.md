---
doc: ps-verbatim
status: filled
last_updated: 2026-12-11
---

# PS02 Waste Management — word for word
> Source: https://quasar-vppcoe.vercel.app/api/problems/pdf (pages for PS02), pulled 11 Dec 2026 with `pdftotext -layout`. Track page: https://quasar-vppcoe.vercel.app/tracks/t-2 (also has a "Watch PS Video" link). Point of contact: Dheeraj Sarfare, +91 86920 42774. Do not edit the text below; table cells in the PDF wrap oddly, so the essential-requirements table is re-typed cleanly in `02-PRODUCT/PRD.md §2`.

```text
DOMAIN
WASTE
MANAGEMENT
AI-Powered IoT-Enabled Smart Dustbin & Decentralized
Organic Waste-to-Compost Platform

  PS DEFINITION:
  Housing societies generate large amounts of biodegradable waste, such as fruit and vegetable
  peels, tea leaves, and food scraps, but its management often lacks proper segregation,
  automated stirring, moisture control, real-time monitoring, batch traceability, and compost
  maturity assessment. CompostIQ addresses these challenges through an IoT-enabled smart
  dustbin and composting unit connected to a centralized software platform. It collects,
  segregates, and weighs organic waste while using sensors for real-time monitoring, automated
  stirring, and controlled moisture correction. AI-assisted compost maturity estimation provides
  explainable recommendations and identifies when compost is ready. Each batch receives a
  unique identity to track its complete journey from waste intake to final harvest. The platform
  also manages compost inventory, quality inspection, internal reuse, and external sales through a
  marketplace connecting producers with potential buyers. The solution must demonstrate a
  functional physical prototype with actual sensor data, safe hardware operation, intelligent AI
  recommendations, and a scalable architecture for deployment across multiple housing
  societies.


SHORT DESCRIPTION:
CompostIQ is an AI-powered, IoT-enabled decentralized waste-to-compost platform that connects a
physical smart dustbin installed in a housing society with automated composting operations and a
centralized digital dashboard. The ESP32 collects real sensor readings from a waterproof DS18B20
temperature sensor, capacitive moisture sensor, and load cell with HX711. The system monitors
compost conditions, schedules or automates stirring, recommends controlled water spraying or dry-
material addition, and reassesses moisture after corrective actions. AI-assisted analytics estimate
compost maturity, identify abnormal conditions, and recommend corrective actions. Every batch is
assigned a unique ID and tracked through Active, Curing, and Ready for Harvest stages, with final
inspection and operator approval before harvesting. Finished compost is weighed, recorded in
inventory, and made available for internal reuse or external sale through a circular marketplace. The
platform provides role-based access, operational alerts, batch traceability, and environmental impact
reporting. One housing society. One physical smart dustbin. Automated composting. Real sensor
data. Traceable batches. A circular compost marketplace.
CORE FEATURES:
1. Smart Dustbin & Organic Waste Collection: Develop and install a physical smart dustbin and
composting unit in a housing society. Collect suitable organic waste, including fruit peels, vegetable
peels, and tea leaves, while removing plastic, glass, metal, and other unsuitable materials.

2. IoT-Based Monitoring & Weight Tracking: Integrate an ESP32, waterproof DS18B20 temperature
sensor, capacitive moisture sensor, and load cell with HX711. Monitor incoming waste weight, compost
temperature, moisture, and finished compost weight using actual sensor readings.

3. Automated Stirring & Intelligent Moisture Management: Implement a motorized stirring
mechanism that operates at suitable intervals. Alert operators when stirring is due and support
controlled water spraying for dry compost or recommendations to add dry leaves and other suitable
dry material when compost is too wet. Recheck moisture after mixing.

4. AI-Assisted Composting & Harvest Management: Analyze sensor trends and processing history to
estimate compost maturity, detect abnormal conditions, and recommend corrective actions. Track
batches through Active, Curing, and Ready for Harvest stages, requiring final inspection and operator
approval before harvest.

5. Batch Traceability & Quality Management: Assign a unique ID to every batch and record its source,
waste type, starting weight, sensor readings, stirring events, moisture corrections, processing history,
inspection results, approval status, and final compost weight.

6. Compost Inventory & Circular Marketplace: Record packaged compost, manage inventory, list
eligible batches, recommend potential buyers and indicative prices, and track orders, delivery, internal
reuse, and external sales.

7. Unified Dashboard, Security & Impact Reporting: Provide live sensor readings, historical trends,
batch status, alerts, and operational analytics. Implement role-based access for society administrators,
processing operators, buyers, and platform administrators. Report waste processed, compost
produced, and compost reused or sold.

BUSINESS REQUIREMENTS:

  The business requirements for CompostIQ must emphasize the integration of physical smart-
  dustbin development, IoT-enabled monitoring, automated composting, intelligent moisture
  management, AI-assisted process intelligence, batch-level traceability, and circular compost
  commerce into a unified system.

  Smart Dustbin & Organic Waste Collection
      Physical Smart Dustbin Development: The solution must include the design, development,
      and deployment of a functional physical smart dustbin and composting unit situated within
      a housing society. The unit must support suitable organic waste collection and provide an
      integrated mechanism for monitoring and processing the collected waste.

      Waste Collection & Segregation: The system must support separate collection and storage of
      wet waste and dry waste in designated bins. Suitable organic waste, including fruit peels,
      vegetable peels, and tea leaves, must be collected for composting. Plastic, glass, metal, and
      other unsuitable contaminants must be kept separate and excluded from the composting
      process.
  Batch Management: Every waste batch must receive a unique ID. The system must record
  waste type, starting weight, collection date, source, and subsequent processing information.
  Incoming Waste Weight Measurement: A load cell with an HX711 amplifier must measure
  incoming waste weight and associate the measurement with the correct batch and
  timestamp.

IoT Sensor Monitoring & Connectivity
  A waterproof DS18B20 sensor monitors compost temperature and records live and historical
  readings, while a capacitive moisture sensor detects whether compost is too wet or dry
  using calibrated thresholds.
  The ESP32 collects actual sensor data and transmits timestamped readings to the backend
  through Wi-Fi using MQTT or HTTP.
  The dashboard displays live readings, historical trends, batch status, and connectivity while
  detecting disconnected devices, outdated readings, sensor faults, and abnormal
  measurements.

Automated Stirring & Moisture Management
  The unit uses a motorized mechanism to stir compost at suitable intervals, improving airflow
  and uniform decomposition. The system tracks stirring schedules, alerts operators when
  stirring is due, and automatically operates the mechanism according to configured intervals
  and safety conditions.
  When compost is too dry, it recommends the required water quantity for controlled
  spraying; when too wet, it suggests adding dry leaves or other dry materials and improving
  airflow. A controlled water-spraying mechanism with operating limits prevents overwatering.
  After stirring, spraying, or adding dry materials, the system rechecks moisture levels to
  evaluate improvement, following calibrated measurements or documented operating rules.
  Timely alerts and corrective recommendations help prevent excess moisture and bad odour,
  while motorized stirring and spraying include proper safety interlocks and control limits.

Compost Lifecycle & Harvest Management
  Compost Stage Tracking: Each batch must have one of three lifecycle statuses: Active,
  Curing, or Ready for Harvest. Stage transitions must be recorded with timestamps and
  supporting information.
  AI-Assisted Maturity Estimation: The platform must estimate compost maturity using
  temperature and moisture trends, processing duration, and batch history where available.
  Predictions must be clearly identified as estimates.
  Batch Management: Every waste batch must receive a unique ID. The system must record
  waste type, starting weight, collection date, source, and subsequent processing information.
  Incoming Waste Weight Measurement: A load cell with an HX711 amplifier must measure
  incoming waste weight and associate the measurement with the correct batch and
  timestamp.
AI-ASSISTED INTELLIGENCE & CORRECTIVE ACTIONS:
   Anomaly Detection: The platform must identify unusual temperature, moisture, or weight
   readings using configured thresholds and AI-assisted analysis where sufficient data is available.

   Actionable Recommendations: The system must recommend relevant actions, including stirring
   compost, spraying controlled quantities of water, adding dry material, improving airflow, or
   requesting operator inspection.

   Compost Output Prediction: The platform should estimate expected compost output using
   incoming waste weight, processing history, and available historical data. Predicted output must be
   distinguished from actual measured weight.

   Explainable AI Outputs: Recommendations and maturity estimates must include understandable
   reasons and supporting data. The system must not present predicted measurements or maturity
   estimates as verified physical results.


BATCH TRACEABILITY & QUALITY VALIDATION:
Complete Batch History: Each batch must maintain a traceable history covering its source, initial
weight, sensor readings, stirring events, moisture corrections, processing stages, and final
compost weight.

   Processing Event Logging: The system must record relevant events, including operator
   actions, automated stirring, water spraying, dry-material additions, alerts, status changes, and
   inspections.

   Quality Checks & Operator Approval: The application must support inspection records and
   operator approval before a batch is marked ready for harvest or made available for
   marketplace listing.

   Auditability: Authorized users must be able to review batch processing and validation
   records. Any quality or certification claims must be supported by appropriate evidence.

COMPOST INVENTORY & MARKETPLACE:
1. Inventory Management:
    The platform must record finished compost quantities, packaging information, batch IDs, and
available inventory. Inventory must be updated after packaging, reuse, sale, or dispatch.

2. Compost Listings:
   Authorized users must be able to list eligible compost batches with available quantity, relevant
quality information, maturity status, and indicative pricing.

3. Buyer Matching & Price Recommendations:
   The system should recommend potential buyers and indicative prices based on available quantity,
location, demand, and recorded quality information.

4. Orders & Circular Reuse:
   The platform must support order creation, inventory allocation, order status tracking, delivery
coordination, and recording of compost reused within the housing society.
DASHBOARD, ACCESS CONTROL & IMPACT REPORTING:
1. Unified Operational Dashboard:
   The dashboard must display live sensor readings, historical trends, device connectivity, batch stages,
stirring schedules, moisture alerts, corrective actions, harvest readiness, inventory, and marketplace
activity.

2. Role-Based Access Control:
  The platform must support appropriate permissions for society administrators, processing operators,
buyers, and platform administrators. Users must only access functions authorized for their roles.

3. Environmental Impact Tracking:
  The system must report total waste processed, finished compost produced, and compost reused or
sold. Any estimated waste diversion or environmental impact must be identified as an estimate and
supported by recorded data.

4. Scalability:
  The architecture must support an initial pilot with one physical smart dustbin and composting unit
in one housing society, with a clear path toward managing multiple units and housing societies.


EXPECTED OUTCOME:
A demonstrable AI-powered, IoT-enabled smart-dustbin and automated composting prototype that
combines physical waste collection, real-time sensor monitoring, automated stirring, intelligent
moisture management, AI-assisted compost maturity estimation, batch-level traceability, and a
circular compost marketplace.

The solution will enable a housing society to monitor organic waste from collection through
processing and final harvest, maintain transparent batch records, identify abnormal composting
conditions, and connect finished compost with potential buyers or internal users.
The prototype will establish a practical foundation for scaling decentralized organic waste
management across multiple housing societies.
One housing society. One physical smart dustbin. Automated stirring. Intelligent moisture control.
Real sensor data. Traceable compost batches. A circular compost marketplace.
PS :- WASTE MANGEMENT ESSENTIAL
REQUIREMENTS

Essential Requirement         Description

                              Keep wet waste and dry waste separately in designated
    Waste Segregation
                              bins for proper waste collection and disposal.

                              Give each batch a unique ID. Save the waste type, starting
    Batch Management
                              weight, date and source.

                              A waterproof DS18B20 sensor checks the compost
  Temperature Monitoring
                              temperature during processing.

                              A capacitive sensor checks whether the compost is too wet
    Moisture Monitoring
                              or too dry and helps guide corrections.

                              If the compost is too dry, use a small, controlled water
  Moisture Management &
                              spray. If it is too wet, add dry leaves or other dry material
        Corrections
                              and improve airflow. Check the sensor reading again.

                              A motorized mechanism automatically stirs the compost at
    Automatic Stirring        suitable intervals to improve airflow and ensure uniform
                              decomposition.

                              The system alerts the operator when it is time to stir the
                              compost. It monitors moisture levels and recommends the
                              quantity of water to spray when the waste is too dry or the
 Smart Stirring & Moisture
                              quantity of dry leaves or other dry material to add when the
          Control
                              waste is too wet. After mixing, it checks the moisture level
                              again to maintain proper composting conditions and
                              prevent excess moisture and bad odour.

                              Use a removable tray or drawer to take out finished
 Removable Collection Tray
                              compost after curing and final readiness checks.

                              A load cell with an HX711 module records incoming waste
     Weight Tracking
                              weight and finished compost weight.

                              The ESP32 collects real sensor readings and sends them to
     ESP32 & Live Data
                              the server over Wi-Fi using MQTT or HTTP.

                              Show live readings, trends and batch status. Warn the
   Dashboard, Alerts & AI
                              operator about unusual readings and suggest simple
                              actions
 Show live readings, trends
 and batch status. Warn the   Show Active, Curing or Ready for Harvest. Use sensor
   operator about unusual     trends to estimate maturity, then check the compost
readings and suggest simple   before removing it.
          actions.
PS :- WASTE MANGEMENT ESSENTIAL
REQUIREMENTS

  Essential Requirement                              Description


     Waste Collection &       Collect fruit peels, vegetable peels, tea leaves and other
                              suitable food waste. Remove plastic, glass and metal.Save
 SegregationBatch History &
                              sensor readings, process steps, inspection results and
       Quality Check
                              operator approval for every batch.

                              Give each batch a unique ID. Save the waste type, starting
Batch ManagementCompost       weight, date and source.Record packaged compost. List
  Inventory & Marketplace     finished batches, find buyers and track orders or reuse
                              within the society.

       Temperature            Show waste processed, compost produced and compost
  MonitoringImpact & User     reused or sold. Give each user access only to their allowed
           Access             tasks.
```

## Longer PS definition on the track page (tracks/t-2), word for word
This is longer than the PDF version. The key added line: **"The problem is not merely waste collection, but the absence of an integrated, measurable, and intelligent waste-to-compost lifecycle."**

```text
Housing societies generate significant quantities of biodegradable waste, including
fruit peels, vegetable peels, tea leaves, and other suitable food waste. However,
decentralized organic waste management often relies on manual monitoring and lacks
effective segregation, automated stirring, moisture control, batch traceability, and
reliable compost maturity assessment. Conventional waste collection systems provide
limited visibility into waste quantities and processing conditions, while compost
producers face challenges in validating finished compost, managing inventory, and
connecting with potential buyers. The problem is not merely waste collection, but the
absence of an integrated, measurable, and intelligent waste-to-compost lifecycle.
ComposTIQ addresses this challenge by developing a physical IoT-enabled smart
dustbin and composting unit installed within a housing society, connected to a
centralized software platform. The system combines real-time sensor monitoring,
automated stirring, controlled moisture correction, AI-assisted compost maturity
estimation, batch-level traceability, and a circular compost marketplace.
The platform enables organic waste to be collected, weighed, monitored, processed,
inspected, and converted into reusable compost. Every batch maintains a unique
identity and a traceable history from waste intake to final harvest, internal reuse, or
external sale. The solution must demonstrate a functional physical prototype with
actual sensor data, safe hardware operation, explainable AI-assisted recommendations,
and a scalable architecture suitable for deployment across multiple housing societies.
```
