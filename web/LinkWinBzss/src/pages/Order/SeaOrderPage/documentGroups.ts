import css from './Editor.module.css'

export const groups = {
  create: [
    ['Booking', 'CustomerId OrderDate'],
    ['Plan', 'ServTypeId ServNameId CustAgentId Remark']
  ],
  bill: [
    ['BillVoyage', 'WaybillNo CarrierId Vessel VoyageNo', css.billVoyage],
    ['BillPorts', 'CustomsPortId CustomsId OriginPortName DestPortName', css.billPorts],
    ['Parties', 'ConsigneeId BrokerAuthCode ShipperName', css.parties],
    ['BillSchedule', 'ETA ArrivedAt DischargedAt', css.billSchedule],
    ['Cargo', 'Packages GrossWeight Volume Remark', css.billCargo]
  ],
  invoice: [
    ['Invoice', 'InvoiceNo ExporterName InvoiceDate'],
    ['AmountAndRemark', 'Currency TtlAmount Remark']
  ]
} as const
