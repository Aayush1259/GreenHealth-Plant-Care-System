"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Check, Globe, Info, Leaf, Lightbulb, Pill, Shield } from 'lucide-react';

import { detectPlantDisease, type DetectPlantDiseaseOutput } from "@/ai/flows/detect-plant-disease";
import { BottomNavbar } from '@/components/BottomNavbar';
import { Icons } from '@/components/icons';
import { PhotoPicker } from '@/components/PhotoPicker';
import { SafetyNote } from "@/components/SafetyNote";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from "@/hooks/use-toast";
import { getAiToken } from "@/lib/ai-token";
import { recordUserActivity } from '@/services/activity-service';

// Plant disease sample images
const sampleImages = [
  'https://images.pexels.com/photos/6597437/pexels-photo-6597437.jpeg?auto=compress&cs=tinysrgb&w=500',
];

export default function DiseaseDetectionPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const [photo, setPhoto] = useState('');
  const [answer, setAnswer] = useState<DetectPlantDiseaseOutput | null>(null);
  const [loading, setLoading] = useState(false);

  // A photo that was not checked is never shown as a result.
  const diseaseResults = answer && !answer.failed ? answer : null;

  const handleDetectDisease = async () => {
    setLoading(true);
    setAnswer(null);
    try {
      const result = await detectPlantDisease({ photoUrl: photo, idToken: await getAiToken() });
      setAnswer(result);
      if (result.failed) return;
      const plant = result.detectedPlant || 'plant';
      await recordUserActivity(user, {
        type: 'disease_detection',
        title: result.diseaseDetected ? `Problem found: ${result.diseaseName}` : `Checked ${plant}`,
        description: result.diseaseDetected ? `On ${plant}` : 'No problem seen in the photo',
        iconType: 'shield',
      });
    } catch (error) {
      console.error('Error checking plant:', error);
      toast({ variant: 'destructive', title: 'Could not check the photo', description: 'Check your connection and try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="flex items-center">
          <Shield className="h-7 w-7 text-primary mr-2" />
          <h1 className="text-2xl font-bold text-primary">Disease Detection</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
            <span className="sr-only">Back</span>
          </Button>
        </div>
      </header>

      <section className="mb-6">
        <p className="text-muted-foreground text-sm">
          Upload or capture a photo of your plant to detect potential diseases and get treatment recommendations.
        </p>
      </section>

      <Card className="border border-border/30 shadow-sm overflow-hidden mb-8">
        <CardContent className="p-4 md:p-6">
          <PhotoPicker
            photo={photo}
            onPhoto={(next) => {
              setPhoto(next);
              setAnswer(null);
            }}
            samples={sampleImages}
            disabled={loading}
            placeholder={
              <>
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
                  <Shield className="h-8 w-8 text-amber-700" />
                </div>
                <p className="text-center text-sm font-medium">Your photo will show here</p>
              </>
            }
          >
            <Button onClick={handleDetectDisease} disabled={loading || !photo} className="w-full">
              {loading ? (
                <>
                  <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                  Checking your plant...
                </>
              ) : (
                <>Detect Disease</>
              )}
            </Button>
          </PhotoPicker>
        </CardContent>
      </Card>

      {answer?.failed && (
        <Alert role="alert" className="mb-8 border-amber-300 bg-amber-50 text-amber-900">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>This photo was not checked</AlertTitle>
          <AlertDescription>{answer.quickSummary}</AlertDescription>
        </Alert>
      )}

      {/* Disease detection results section */}
      {diseaseResults ? (
        <div className="mb-20">
          {/* Summary Card */}
          <Card className="mb-4 border-green-100 overflow-hidden">
            <CardHeader className="bg-green-50/50 pb-3 border-b border-green-100">
              <div className="flex justify-between items-center">
                <CardTitle className="text-xl text-green-700 flex items-center">
                  <Leaf className="mr-2 h-5 w-5" />
                  Plant Analysis Results
              </CardTitle>
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  {diseaseResults.confidence ? `${diseaseResults.confidence}% sure (the AI's own guess)` : "Checked"}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="pt-4">
              {/* Plant and Disease Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="bg-green-50/30 p-4 rounded-lg border border-green-100">
                  <h3 className="text-base font-medium text-green-800 mb-1">Identified Plant</h3>
                  <p className="text-base text-green-700">
                    {diseaseResults.detectedPlant || "Unknown Plant"}
                  </p>
                </div>
                
                <div className={`p-4 rounded-lg border ${diseaseResults.diseaseDetected 
                  ? "bg-amber-50/30 border-amber-100" 
                  : "bg-green-50/30 border-green-100"}`}>
                  <h3 className="text-base font-medium text-green-800 mb-1">Plant Condition</h3>
                  <p className={`text-base ${diseaseResults.diseaseDetected 
                    ? "text-amber-700" 
                    : "text-green-700"}`}>
                    {diseaseResults.diseaseDetected ? diseaseResults.diseaseName : "No problem seen in this photo"}
                  </p>
                </div>
              </div>
              
              <SafetyNote />

              {/* Quick Summary */}
              {diseaseResults.quickSummary && (
                <div className="mb-6 bg-background p-4 rounded-lg border">
                  <h3 className="font-medium mb-2 flex items-center">
                    <Info className="mr-2 h-4 w-4 text-primary" />
                    Problem Overview
                  </h3>
                  <p className="text-sm text-muted-foreground">{diseaseResults.quickSummary}</p>
                </div>
              )}
              
              {/* Key Actions - Immediate recommendations */}
              {diseaseResults.recommendedActions && (
                <section className="mb-4">
                  <h3 className="text-base font-semibold mb-2">Recommended Actions</h3>
                  <div className="space-y-2">
                    {diseaseResults.recommendedActions.split('\n').filter(part => part.trim()).map((part, idx) => {
                      // Parse out the method and description, accounting for different formats
                      let method = '';
                      let description = '';
                      
                      // Check for Markdown format: **Method:** Description
                      const markdownMatch = part.match(/^\*\*([^*:]+):?\*\*\s*(.+)/);
                      // Check for simple format: Method: Description
                      const colonMatch = !markdownMatch && part.match(/^([^:]+):\s*(.+)/);
                      
                      if (markdownMatch) {
                        method = markdownMatch[1].trim();
                        description = markdownMatch[2].trim();
                      } else if (colonMatch) {
                        method = colonMatch[1].trim();
                        description = colonMatch[2].trim();
                      } else {
                        // If no specific format, use the whole line
                        description = part.trim();
                      }
                      
                      return (
                        <div key={idx} className="flex gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-400 mt-1.5 flex-shrink-0"></div>
                          <div>
                            {method && <span className="font-medium">{method} </span>}
                            {description && <span className="text-muted-foreground">{description}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </CardContent>
          </Card>

          {/* Detailed Analysis Tabs */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <Shield className="mr-2 h-5 w-5 text-primary" />
                Detailed Analysis
              </CardTitle>
              <CardDescription>
                Explore comprehensive information about your plant's condition
              </CardDescription>
            </CardHeader>
            
            <CardContent className="pt-2">
              <Accordion type="multiple" className="w-full">
                {/* Diagnosis Section */}
                <AccordionItem value="diagnosis" className="border rounded-md mb-3 shadow-sm">
                  <AccordionTrigger className="text-sm font-medium px-3 py-2 bg-secondary/50 hover:bg-secondary text-foreground hover:no-underline rounded-t-md">
                    <div className="flex items-center w-full">
                      <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center mr-2">
                        <Info className="h-4 w-4 text-amber-600" />
                      </div>
                      <span>Diagnosis & Symptoms</span>
                      {(diseaseResults.plantCondition || diseaseResults.symptoms) && (
                        <Badge variant="outline" className="ml-auto text-[10px] bg-green-50 border-green-200">Key Info</Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-0 py-0 overflow-hidden">
                    <div className="grid grid-cols-1 divide-y divide-border/50">
                      {/* Plant Condition */}
                      {diseaseResults.plantCondition && (
                        <div className="p-4">
                          <h4 className="font-medium mb-2 text-sm flex items-center">
                            <Leaf className="h-4 w-4 text-amber-600 mr-2" />
                            Plant Condition
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-2">
                            {diseaseResults.plantCondition.split('\n').filter(line => line.trim()).map((line, index) => (
                              <p key={index}>{line.replace(/\*\*/g, '')}</p>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Symptoms */}
                      {diseaseResults.symptoms && (
                        <div className="p-4">
                          <h4 className="font-medium mb-2 text-sm flex items-center">
                            <Check className="h-4 w-4 text-red-600 mr-2" />
                            Visible Symptoms
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-2">
                            {diseaseResults.symptoms.split('\n').filter(line => line.trim()).map((line, index) => (
                              <p key={index}>{line.replace(/\*\*/g, '')}</p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    </AccordionContent>
                  </AccordionItem>

                {/* Treatment Section */}
                <AccordionItem value="treatment" className="border rounded-md mb-3 shadow-sm">
                  <AccordionTrigger className="text-sm font-medium px-3 py-2 bg-secondary/50 hover:bg-secondary text-foreground hover:no-underline rounded-t-md">
                    <div className="flex items-center w-full">
                      <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center mr-2">
                        <Pill className="h-4 w-4 text-blue-600" />
                      </div>
                      <span>Treatment & Care</span>
                      {(diseaseResults.treatments || diseaseResults.careInstructions) && (
                        <Badge variant="outline" className="ml-auto text-[10px] bg-green-50 border-green-200">Important</Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-0 py-0 overflow-hidden">
                    <div className="grid grid-cols-1 divide-y divide-border/50">
                      {/* Causes */}
                      {diseaseResults.causes && (
                        <div className="p-4">
                          <h4 className="font-medium mb-2 text-sm flex items-center">
                            <Info className="h-4 w-4 text-amber-600 mr-2" />
                            Likely Causes
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-2">
                            {diseaseResults.causes.split('\n').filter(line => line.trim()).map((line, i) => {
                              const cleanLine = line.replace(/\*\*/g, '');
                              return (
                                <div key={i} className={i === 0 ? "" : "ml-4 mt-2"}>
                                  {cleanLine.startsWith("- ") ? (
                                    <div className="flex items-start">
                                      <div className="h-2 w-2 rounded-full bg-amber-200 mt-1.5 mr-2"></div>
                                      <p>{cleanLine.substring(2)}</p>
                                    </div>
                                  ) : (
                                    <p>{cleanLine}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Treatments */}
                      {diseaseResults.treatments && (
                        <section className="mb-4">
                          <h3 className="text-base font-semibold mb-2">Treatment Options</h3>
                          <div className="space-y-2">
                            {diseaseResults.treatments.split('\n').filter(part => part.trim()).map((part, idx) => {
                              // Parse out the method and description, accounting for different formats
                              let method = '';
                              let description = '';
                              
                              // Check for Markdown format: **Method:** Description
                              const markdownMatch = part.match(/^\*\*([^*:]+):?\*\*\s*(.+)/);
                              // Check for simple format: Method: Description
                              const colonMatch = !markdownMatch && part.match(/^([^:]+):\s*(.+)/);
                              
                              if (markdownMatch) {
                                method = markdownMatch[1].trim();
                                description = markdownMatch[2].trim();
                              } else if (colonMatch) {
                                method = colonMatch[1].trim();
                                description = colonMatch[2].trim();
                              } else {
                                // If no specific format, use the whole line
                                description = part.trim();
                              }
                              
                              return (
                                <div key={idx} className="flex gap-2">
                                  <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0"></div>
                                  <div>
                                    {method && <span className="font-medium">{method} </span>}
                                    {description && <span className="text-muted-foreground">{description}</span>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* Care Instructions */}
                      {diseaseResults.careInstructions && (
                        <div className="p-4">
                          <h4 className="font-medium mb-2 text-sm flex items-center">
                            <Leaf className="h-4 w-4 text-green-600 mr-2" />
                            Care Instructions
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-2">
                            <p>{diseaseResults.careInstructions.replace(/\*\*/g, '')}</p>
                            
                            {diseaseResults.fertilizerRecommendation && (
                              <div className="mt-3 pt-3 border-t border-border/50">
                                <p className="font-medium mb-1 text-sm">Fertilizer Recommendations:</p>
                                <p>{diseaseResults.fertilizerRecommendation.replace(/\*\*/g, '')}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    </AccordionContent>
                  </AccordionItem>

                {/* Prevention Section */}
                <AccordionItem value="prevention" className="border rounded-md mb-3 shadow-sm">
                  <AccordionTrigger className="text-sm font-medium px-3 py-2 bg-secondary/50 hover:bg-secondary text-foreground hover:no-underline rounded-t-md">
                    <div className="flex items-center w-full">
                      <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center mr-2">
                        <Shield className="h-4 w-4 text-green-600" />
                      </div>
                      <span>Prevention & Long-term Care</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-0 py-0 overflow-hidden">
                    <div className="grid grid-cols-1 divide-y divide-border/50">
                      {/* Prevention */}
                      {diseaseResults.prevention && (
                        <div className="p-4">
                          <h4 className="font-medium mb-2 text-sm flex items-center">
                            <Shield className="h-4 w-4 text-green-600 mr-2" />
                            Prevention Guide
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-3">
                            {diseaseResults.prevention.split('\n').filter(line => line.trim()).map((part, index) => {
                              // Clean up any markdown formatting
                              const cleanPart = part.replace(/\*\*/g, '');
                              
                              // Check if starts with a bullet point or number
                              const isBulletPoint = cleanPart.trim().startsWith("- ") || cleanPart.trim().match(/^\d+\./);
                              
                              if (isBulletPoint) {
                                return (
                                  <div key={index} className="flex items-start ml-2">
                                    <div className="h-2 w-2 rounded-full bg-green-200 mt-1.5 mr-2"></div>
                                    <p>{cleanPart.replace(/^- /, "").replace(/^\d+\.\s*/, "")}</p>
                                  </div>
                                );
                              } else {
                                // Check if it's a section title (all caps or with **)
                                const isSectionTitle = cleanPart.match(/^[A-Z\s]{5,}$/) || part.includes("**");
                                
                                if (isSectionTitle) {
                                  return (
                                    <p key={index} className="font-medium text-green-700 mt-3">
                                      {cleanPart}
                                    </p>
                                  );
                                }
                                
                                return <p key={index}>{cleanPart}</p>;
                              }
                            })}
                          </div>
                        </div>
                      )}

                      {/* Additional Tips */}
                      {diseaseResults.additionalTips && (
                        <div className="p-4">
                          <h4 className="font-medium mb-2 text-sm flex items-center">
                            <Lightbulb className="h-4 w-4 text-amber-600 mr-2" />
                            Additional Tips
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-2">
                            {diseaseResults.additionalTips && diseaseResults.additionalTips.split('\n').filter(line => line.trim()).map((tip, index) => {
                              // Clean up any markdown formatting
                              const cleanTip = tip.replace(/\*\*/g, '');
                              
                              // Check if this is a numbered item
                              const isNumbered = cleanTip.trim().match(/^\d+\.\s/);
                              
                              if (isNumbered) {
                                const number = cleanTip.match(/^(\d+)\./)?.[1] || '';
                                const content = cleanTip.replace(/^\d+\.\s*/, '');
                                
                                return (
                                  <div key={index} className="flex items-start gap-2 mb-2">
                                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-medium text-xs">
                                      {number}
                                    </span>
                                    <p>{content}</p>
                                  </div>
                                );
                              }
                              
                              // Check if it's a header (with ** formatting)
                              if (tip.includes('**')) {
                                return (
                                  <p key={index} className="font-medium text-amber-700 mt-3">
                                    {cleanTip}
                                  </p>
                                );
                              }
                              
                              return <p key={index}>{cleanTip}</p>;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                    </AccordionContent>
                  </AccordionItem>

                {/* Advanced Information Section */}
                {diseaseResults.ecosystemImpact && (
                  <AccordionItem value="advanced" className="border rounded-md mb-3 shadow-sm">
                    <AccordionTrigger className="text-sm font-medium px-3 py-2 bg-secondary/50 hover:bg-secondary text-foreground hover:no-underline rounded-t-md">
                      <div className="flex items-center w-full">
                        <div className="w-7 h-7 rounded-full bg-violet-100 flex items-center justify-center mr-2">
                          <Globe className="h-4 w-4 text-violet-600" />
                        </div>
                        <span>Environmental Considerations</span>
                        <Badge variant="outline" className="ml-auto text-[10px] bg-violet-50 border-violet-200">Expert</Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-0 py-0 overflow-hidden">
                      <div className="p-4">
                        <h4 className="font-medium mb-2 text-sm flex items-center">
                          <Globe className="h-4 w-4 text-violet-600 mr-2" />
                          Ecosystem Impact
                        </h4>
                        <div className="text-sm text-muted-foreground space-y-2">
                          {diseaseResults.ecosystemImpact.split('\n').filter(line => line.trim()).map((line, index) => (
                            <p key={index}>{line.replace(/\*\*/g, '')}</p>
                          ))}
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      ) : null}

        {/* Bottom Navigation */}
      <BottomNavbar />
    </div>
  );
}
