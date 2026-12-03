WITH EnumVals AS (
    -- Every enum with its values: "0 = Name | 1 = Name ..."
    SELECT  e.NAME AS EnumName,
            STRING_AGG(CAST(CAST(v.ENUMVALUE AS varchar(10)) + ' = ' + v.NAME AS nvarchar(max)), N' | ')
                WITHIN GROUP (ORDER BY v.ENUMVALUE) AS EnumValues
    FROM    ENUMIDTABLE e
    JOIN    ENUMVALUETABLE v ON v.ENUMID = e.ID
    GROUP BY e.NAME
    UNION ALL
    SELECT  N'NoYes', N'0 = No | 1 = Yes'
    WHERE   NOT EXISTS (SELECT 1 FROM ENUMIDTABLE WHERE NAME = 'NoYes')
),
FieldMap AS (
    -- Fields whose enum name differs from the field name
    SELECT TableName, FieldName, CAST(EnumName AS nvarchar(100)) AS EnumName
    FROM (VALUES
        ('CURRENCY','ROUNDOFFTYPESALES','RoundOffType'),
        ('CURRENCY','ROUNDOFFTYPEPURCH','RoundOffType'),
        ('CURRENCY','ROUNDOFFTYPEPRICE','RoundOffType')
    ) x(TableName, FieldName, EnumName)

    UNION ALL   -- Yes/No check boxes on InventModelGroup
    SELECT 'INVENTMODELGROUP', f.F, N'NoYes'
    FROM (VALUES ('STOCKEDPRODUCT'),('NEGATIVEPHYSICAL'),('NEGATIVEFINANCIAL'),
                 ('POSTONHANDPHYSICAL'),('POSTONHANDFINANCIAL'),
                 ('MANDATORYREGISTER'),('MANDATORYRECEIVE'),('MANDATORYPICK'),('MANDATORYDEDUCT'),
                 ('QUARANTINECONTROL'),('RESERVEBYDATE'),('RESERVEREVERSED'),
                 ('INCLPHYSICALVALUEINCOST'),('STANDARDCOST'),
                 ('POSTPHYSICALPURCHASE'),('POSTPHYSICALREVENUE'),
                 ('PDSSAMELOT'),('PDSCONSREQ'),('PDSREQVENDBATCHDETAIL')) f(F)

    UNION ALL   -- Yes/No check boxes on the 3 order-settings tables
    SELECT t.T, f.F, N'NoYes'
    FROM       (VALUES ('INVENTITEMPURCHSETUP'),('INVENTITEMSALESSETUP'),('INVENTITEMINVENTSETUP')) t(T)
    CROSS JOIN (VALUES ('OVERRIDE'),('MANDATORYINVENTSITE'),('MANDATORYINVENTLOCATION'),
                       ('STOPPED'),('CALENDARDAYS')) f(F)

    UNION ALL   -- Item sales reservation: candidate enums (reservation enums with Automatic + Explosion)
    SELECT 'INVENTMODELGROUP', 'MCRRESERVATION', e.NAME
    FROM   ENUMIDTABLE e
    JOIN   ENUMVALUETABLE v ON v.ENUMID = e.ID
    WHERE  e.NAME LIKE '%Reserv%'
    GROUP BY e.NAME
    HAVING SUM(CASE WHEN v.NAME IN ('Automatic','Explosion') THEN 1 ELSE 0 END) = 2
)
SELECT
    c.TABLE_NAME        AS TableName,
    c.ORDINAL_POSITION  AS Pos,
    c.COLUMN_NAME       AS FieldName,
    c.DATA_TYPE         AS DataType,
    CASE
        WHEN c.DATA_TYPE IN ('nvarchar','varchar','nchar','char')
            THEN CASE WHEN c.CHARACTER_MAXIMUM_LENGTH = -1 THEN 'max'
                      ELSE CAST(c.CHARACTER_MAXIMUM_LENGTH AS varchar(10)) END
        WHEN c.DATA_TYPE IN ('numeric','decimal')
            THEN CAST(c.NUMERIC_PRECISION AS varchar(5)) + ',' + CAST(c.NUMERIC_SCALE AS varchar(5))
        ELSE ''
    END                 AS Size,
    c.IS_NULLABLE       AS Nullable,
    CASE WHEN r.EnumName IS NOT NULL THEN 'Yes' ELSE '' END AS IsEnum,
    r.EnumName,
    ev.EnumValues
FROM INFORMATION_SCHEMA.COLUMNS c
LEFT JOIN FieldMap m
       ON m.TableName = c.TABLE_NAME
      AND m.FieldName = c.COLUMN_NAME
LEFT JOIN EnumVals nm                       -- enum with the same name as the field
       ON c.DATA_TYPE = 'int'
      AND m.EnumName IS NULL
      AND nm.EnumName = c.COLUMN_NAME
CROSS APPLY (SELECT COALESCE(m.EnumName, nm.EnumName) AS EnumName) r
LEFT JOIN EnumVals ev
       ON ev.EnumName = r.EnumName
WHERE c.TABLE_NAME IN ('INVENTMODELGROUP','CURRENCY',
                       'INVENTITEMPURCHSETUP','INVENTITEMSALESSETUP','INVENTITEMINVENTSETUP')
ORDER BY c.TABLE_NAME, c.ORDINAL_POSITION, r.EnumName;