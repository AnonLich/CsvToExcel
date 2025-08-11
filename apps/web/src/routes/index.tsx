import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect, useMemo } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Upload, Download, FileSpreadsheet, Settings } from "lucide-react";

export const Route = createFileRoute("/")({
  component: HomeComponent,
});

interface CSVData {
  data: string[][];
  meta: Papa.ParseMeta;
}

const STORAGE_KEY = 'csv-converter-selected-columns';

function HomeComponent() {
  const [csvData, setCsvData] = useState<CSVData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState<Set<number>>(new Set());
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved column preferences from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const columnNames = JSON.parse(saved);
        if (csvData) {
          const indices = new Set<number>();
          csvData.data[0]?.forEach((header, index) => {
            if (columnNames.includes(header)) {
              indices.add(index);
            }
          });
          setSelectedColumns(indices);
        }
      } catch (error) {
        console.error('Error loading saved columns:', error);
      }
    }
  }, [csvData]);

  // Save column preferences to localStorage
  const saveColumnPreferences = (columns: Set<number>) => {
    if (csvData && csvData.data[0]) {
      const columnNames = Array.from(columns).map(index => csvData.data[0][index]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(columnNames));
    }
  };

  // Filter out columns that are mostly empty (less than 10% filled with non-empty values)
  const getValidColumnIndices = (data: string[][]): number[] => {
    if (data.length <= 1) return [];

    const headers = data[0];
    const dataRows = data.slice(1);
    const validColumns: number[] = [];

    headers.forEach((header, index) => {
      // Skip columns with empty or generic headers
      if (!header || header.trim() === '') return;

      // Count non-empty values in this column
      const nonEmptyCount = dataRows.reduce((count, row) => {
        const value = row[index]?.trim();
        return count + (value && value !== '' ? 1 : 0);
      }, 0);

      // Include column if it has data in at least 10% of rows or is an important header
      const fillRate = nonEmptyCount / dataRows.length;
      const isImportantColumn = !header.toLowerCase().includes('formulär') &&
        !header.toLowerCase().includes('form field') &&
        !header.toLowerCase().includes('anpassat') &&
        !header.toLowerCase().includes('ytterligare') &&
        !header.toLowerCase().includes('form response');

      if (fillRate >= 0.1 || isImportantColumn) {
        validColumns.push(index);
      }
    });

    return validColumns;
  };

  // Get valid columns from CSV data
  const validColumnIndices = useMemo(() => {
    return csvData ? getValidColumnIndices(csvData.data) : [];
  }, [csvData]);

  // Get filtered data based on selected columns
  const filteredData = useMemo(() => {
    if (!csvData || selectedColumns.size === 0) return csvData?.data || [];

    return csvData.data.map(row =>
      Array.from(selectedColumns).sort((a, b) => a - b).map(index => row[index] || '')
    );
  }, [csvData, selectedColumns]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error("Please select a CSV file");
      return;
    }

    setIsProcessing(true);

    Papa.parse(file, {
      complete: (results) => {
        const data = results.data as string[][];
        setCsvData({
          data: data,
          meta: results.meta
        });

        // Initialize valid columns as selected if no saved preferences
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved && data[0]) {
          const validColumns = getValidColumnIndices(data);
          const validColumnsSet = new Set(validColumns);
          setSelectedColumns(validColumnsSet);
          saveColumnPreferences(validColumnsSet);
        }

        setIsProcessing(false);
        setShowColumnSelector(true);
        toast.success("CSV file uploaded successfully!");
      },
      error: (error) => {
        console.error("CSV parsing error:", error);
        toast.error("Error parsing CSV file");
        setIsProcessing(false);
      },
      skipEmptyLines: true
    });
  };

  const downloadExcel = () => {
    if (!csvData) {
      toast.error("No CSV data to convert");
      return;
    }

    if (selectedColumns.size === 0) {
      toast.error("Please select at least one column to export");
      return;
    }

    try {
      const worksheet = XLSX.utils.aoa_to_sheet(filteredData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

      XLSX.writeFile(workbook, "converted-data.xlsx");
      toast.success("Excel file downloaded successfully!");
    } catch (error) {
      console.error("Excel generation error:", error);
      toast.error("Error generating Excel file");
    }
  };

  const resetUpload = () => {
    setCsvData(null);
    setSelectedColumns(new Set());
    setShowColumnSelector(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleColumnToggle = (columnIndex: number, checked: boolean) => {
    const newSelectedColumns = new Set(selectedColumns);
    if (checked) {
      newSelectedColumns.add(columnIndex);
    } else {
      newSelectedColumns.delete(columnIndex);
    }
    setSelectedColumns(newSelectedColumns);
    saveColumnPreferences(newSelectedColumns);
  };

  const selectAllColumns = () => {
    if (!csvData?.data[0]) return;
    const validColumns = new Set(validColumnIndices);
    setSelectedColumns(validColumns);
    saveColumnPreferences(validColumns);
  };

  const selectNoColumns = () => {
    const emptyColumns = new Set<number>();
    setSelectedColumns(emptyColumns);
    saveColumnPreferences(emptyColumns);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">CSV to Excel Converter</h1>
          <p className="text-muted-foreground mt-2">
            Upload a CSV file and convert it to Excel format
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Upload CSV File
            </CardTitle>
            <CardDescription>
              Select a CSV file from your computer to convert to Excel
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="csv-file">CSV File</Label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={handleFileUpload}
                disabled={isProcessing}
              />
            </div>

            {csvData && (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800 dark:text-green-200">
                        File processed successfully
                      </p>
                      <p className="text-sm text-green-600 dark:text-green-400">
                        {csvData.data.length} rows, {validColumnIndices.length} valid columns
                        {selectedColumns.size > 0 && ` (${selectedColumns.size} selected)`}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={downloadExcel}
                      className="gap-2"
                      disabled={selectedColumns.size === 0}
                    >
                      <Download className="h-4 w-4" />
                      Download Excel
                    </Button>
                    <Button variant="outline" onClick={resetUpload}>
                      Upload New File
                    </Button>
                  </div>
                </div>

                {showColumnSelector && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" />
                        Select Columns
                      </CardTitle>
                      <CardDescription>
                        Choose which columns to include in the Excel export. Your preferences will be saved for next time.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={selectAllColumns}>
                          Select All
                        </Button>
                        <Button variant="outline" size="sm" onClick={selectNoColumns}>
                          Select None
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto border rounded-lg p-4">
                        {validColumnIndices.map((columnIndex) => {
                          const header = csvData.data[0]?.[columnIndex] || '';
                          return (
                            <div key={columnIndex} className="flex items-center space-x-2">
                              <Checkbox
                                id={`column-${columnIndex}`}
                                checked={selectedColumns.has(columnIndex)}
                                onCheckedChange={(checked) =>
                                  handleColumnToggle(columnIndex, checked === true)
                                }
                              />
                              <Label
                                htmlFor={`column-${columnIndex}`}
                                className="text-sm cursor-pointer truncate flex-1"
                                title={header}
                              >
                                {header}
                              </Label>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedColumns.size > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Data Preview</CardTitle>
                      <CardDescription>
                        First 5 rows of your selected columns ({selectedColumns.size} columns selected)
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse border border-gray-300 text-sm">
                          <thead>
                            <tr className="bg-gray-50 dark:bg-gray-800">
                              {filteredData[0]?.map((header, index) => (
                                <th
                                  key={index}
                                  className="border border-gray-300 px-2 py-1 text-left font-medium"
                                >
                                  {header}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {filteredData.slice(1, 6).map((row, rowIndex) => (
                              <tr key={rowIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                                {row.map((cell, cellIndex) => (
                                  <td
                                    key={cellIndex}
                                    className="border border-gray-300 px-2 py-1 max-w-xs truncate"
                                    title={cell}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {filteredData.length > 6 && (
                        <p className="text-sm text-muted-foreground mt-2">
                          ... and {filteredData.length - 6} more rows
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
